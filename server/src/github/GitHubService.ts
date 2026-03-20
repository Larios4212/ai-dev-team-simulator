import { Octokit } from 'octokit';
import {
  GitHubRepo,
  GitHubIssue,
  GitHubBranch,
  GitHubFileTree,
  GitHubConnectedRepo,
} from '../models/index.js';

export class GitHubService {
  private octokit: Octokit | null = null;
  private _username = '';
  private _avatar = '';

  get username(): string { return this._username; }
  get avatar(): string { return this._avatar; }
  get isConnected(): boolean { return this.octokit !== null; }

  async connect(token: string): Promise<{ username: string; avatar: string }> {
    this.octokit = new Octokit({ auth: token });

    const { data: user } = await this.octokit.rest.users.getAuthenticated();
    this._username = user.login;
    this._avatar = user.avatar_url;

    return { username: this._username, avatar: this._avatar };
  }

  disconnect(): void {
    this.octokit = null;
    this._username = '';
    this._avatar = '';
  }

  private ensureConnected(): Octokit {
    if (!this.octokit) throw new Error('GitHub not connected');
    return this.octokit;
  }

  async listRepos(): Promise<GitHubRepo[]> {
    const ok = this.ensureConnected();
    const { data } = await ok.rest.repos.listForAuthenticatedUser({
      sort: 'updated',
      per_page: 50,
    });

    return data.map(r => ({
      id: r.id,
      name: r.name,
      fullName: r.full_name,
      description: r.description,
      htmlUrl: r.html_url,
      defaultBranch: r.default_branch,
      language: r.language,
      isPrivate: r.private,
      updatedAt: r.updated_at ?? '',
    }));
  }

  async getRepoDetails(owner: string, repo: string): Promise<GitHubConnectedRepo> {
    const ok = this.ensureConnected();

    const [repoData, issuesData, branchesData, treeData, readmeData] = await Promise.allSettled([
      ok.rest.repos.get({ owner, repo }),
      ok.rest.issues.listForRepo({ owner, repo, state: 'open', per_page: 30 }),
      ok.rest.repos.listBranches({ owner, repo, per_page: 30 }),
      ok.rest.git.getTree({ owner, repo, tree_sha: 'HEAD', recursive: 'true' }),
      ok.rest.repos.getReadme({ owner, repo, mediaType: { format: 'raw' } }),
    ]);

    const r = repoData.status === 'fulfilled' ? repoData.value.data : null;
    const repoInfo: GitHubRepo = {
      id: r?.id ?? 0,
      name: r?.name ?? repo,
      fullName: r?.full_name ?? `${owner}/${repo}`,
      description: r?.description ?? null,
      htmlUrl: r?.html_url ?? '',
      defaultBranch: r?.default_branch ?? 'main',
      language: r?.language ?? null,
      isPrivate: r?.private ?? false,
      updatedAt: r?.updated_at ?? '',
    };

    const issues: GitHubIssue[] = issuesData.status === 'fulfilled'
      ? issuesData.value.data.map(i => ({
          number: i.number,
          title: i.title,
          body: i.body ?? null,
          state: i.state,
          labels: i.labels.map(l => typeof l === 'string' ? l : l.name ?? ''),
          htmlUrl: i.html_url,
          createdAt: i.created_at,
        }))
      : [];

    const branches: GitHubBranch[] = branchesData.status === 'fulfilled'
      ? branchesData.value.data.map(b => ({ name: b.name, sha: b.commit.sha }))
      : [];

    const tree: GitHubFileTree[] = treeData.status === 'fulfilled'
      ? (treeData.value.data.tree ?? [])
          .filter(t => t.path && t.type)
          .slice(0, 500)
          .map(t => ({ path: t.path!, type: t.type as 'blob' | 'tree', size: t.size }))
      : [];

    const readme = readmeData.status === 'fulfilled'
      ? String(readmeData.value.data)
      : null;

    return { repo: repoInfo, issues, branches, tree, readme };
  }

  async listIssues(owner: string, repo: string, state: 'open' | 'closed' | 'all' = 'open'): Promise<GitHubIssue[]> {
    const ok = this.ensureConnected();
    const { data } = await ok.rest.issues.listForRepo({
      owner, repo, state, per_page: 50,
    });

    return data.map(i => ({
      number: i.number,
      title: i.title,
      body: i.body ?? null,
      state: i.state,
      labels: i.labels.map(l => typeof l === 'string' ? l : l.name ?? ''),
      htmlUrl: i.html_url,
      createdAt: i.created_at,
    }));
  }

  async getFileContent(owner: string, repo: string, path: string, ref?: string): Promise<string> {
    const ok = this.ensureConnected();
    const { data } = await ok.rest.repos.getContent({
      owner, repo, path, ref,
    });

    if ('content' in data && data.encoding === 'base64') {
      return Buffer.from(data.content, 'base64').toString('utf-8');
    }
    throw new Error(`Cannot read ${path}: not a file or encoding unsupported`);
  }

  async createBranch(owner: string, repo: string, branch: string, fromBranch?: string): Promise<{ sha: string }> {
    const ok = this.ensureConnected();

    const baseBranch = fromBranch ?? (await ok.rest.repos.get({ owner, repo })).data.default_branch;
    const { data: refData } = await ok.rest.git.getRef({
      owner, repo, ref: `heads/${baseBranch}`,
    });

    await ok.rest.git.createRef({
      owner, repo,
      ref: `refs/heads/${branch}`,
      sha: refData.object.sha,
    });

    return { sha: refData.object.sha };
  }

  async commitFile(
    owner: string, repo: string, path: string,
    content: string, message: string, branch: string
  ): Promise<{ sha: string; htmlUrl: string }> {
    const ok = this.ensureConnected();

    let existingSha: string | undefined;
    try {
      const { data } = await ok.rest.repos.getContent({ owner, repo, path, ref: branch });
      if ('sha' in data) existingSha = data.sha;
    } catch { /* file doesn't exist yet, that's fine */ }

    const { data } = await ok.rest.repos.createOrUpdateFileContents({
      owner, repo, path, message, branch,
      content: Buffer.from(content).toString('base64'),
      ...(existingSha ? { sha: existingSha } : {}),
    });

    return {
      sha: data.content?.sha ?? '',
      htmlUrl: data.content?.html_url ?? '',
    };
  }

  async createPR(
    owner: string, repo: string,
    title: string, body: string,
    head: string, base: string
  ): Promise<{ number: number; htmlUrl: string }> {
    const ok = this.ensureConnected();
    const { data } = await ok.rest.pulls.create({
      owner, repo, title, body, head, base,
    });
    return { number: data.number, htmlUrl: data.html_url };
  }

  async createIssue(
    owner: string, repo: string,
    title: string, body: string,
    labels?: string[]
  ): Promise<{ number: number; htmlUrl: string }> {
    const ok = this.ensureConnected();
    const { data } = await ok.rest.issues.create({
      owner, repo, title, body,
      labels: labels ?? [],
    });
    return { number: data.number, htmlUrl: data.html_url };
  }

  async createRepo(
    name: string,
    description: string,
    isPrivate = false
  ): Promise<GitHubRepo> {
    const ok = this.ensureConnected();
    const { data } = await ok.rest.repos.createForAuthenticatedUser({
      name,
      description,
      private: isPrivate,
      auto_init: true,
    });
    return {
      id: data.id,
      name: data.name,
      fullName: data.full_name,
      description: data.description,
      htmlUrl: data.html_url,
      defaultBranch: data.default_branch,
      language: data.language,
      isPrivate: data.private,
      updatedAt: data.updated_at ?? '',
    };
  }

  async commitMultipleFiles(
    owner: string,
    repo: string,
    files: Array<{ path: string; content: string }>,
    message: string,
    branch: string
  ): Promise<Array<{ path: string; sha: string; htmlUrl: string }>> {
    const results: Array<{ path: string; sha: string; htmlUrl: string }> = [];
    for (const file of files) {
      const result = await this.commitFile(owner, repo, file.path, file.content, message, branch);
      results.push({ path: file.path, sha: result.sha, htmlUrl: result.htmlUrl });
    }
    return results;
  }

  /** Build a context string for Claude agents about the connected repo */
  buildRepoContext(connected: GitHubConnectedRepo): string {
    const { repo, issues, tree, readme } = connected;
    const lines: string[] = [
      `## GitHub Repository: ${repo.fullName}`,
      repo.description ? `Description: ${repo.description}` : '',
      `Language: ${repo.language ?? 'Unknown'} | Branch: ${repo.defaultBranch}`,
      '',
    ];

    if (readme) {
      const trimmedReadme = readme.length > 2000 ? readme.slice(0, 2000) + '\n...(truncated)' : readme;
      lines.push('### README', trimmedReadme, '');
    }

    if (tree.length > 0) {
      const filePaths = tree
        .filter(t => t.type === 'blob')
        .slice(0, 80)
        .map(t => t.path);
      lines.push('### File Structure (key files)', filePaths.join('\n'), '');
    }

    if (issues.length > 0) {
      lines.push('### Open Issues');
      for (const issue of issues.slice(0, 15)) {
        lines.push(`- #${issue.number}: ${issue.title}${issue.labels.length ? ` [${issue.labels.join(', ')}]` : ''}`);
      }
      lines.push('');
    }

    return lines.filter(Boolean).join('\n');
  }
}
