# AI Dev Team Simulator

Simulador visual de un equipo de desarrollo de software compuesto por
agentes de IA especializados (Product Manager, Developer, Designer, QA,
DevOps), con estética isométrica inspirada en Habbo/The Sims. Cada agente
razona y actúa en tiempo real sobre una tarea, transmitiendo su
pensamiento a la interfaz por WebSocket.

## Qué resuelve

Explora cómo dividir el ciclo de desarrollo de software (planeación,
código, diseño, pruebas, despliegue) entre agentes de IA con roles
distintos, coordinados para producir un proyecto completo (HTML/CSS/JS)
de principio a fin — incluyendo crear el repositorio en GitHub y subir el
resultado directamente.

## Stack

- **Cliente:** React + TypeScript + Vite, canvas isométrico, streaming en
  tiempo real por WebSocket.
- **Servidor:** Node.js + TypeScript, integración multi-proveedor de IA
  (Groq, Gemini, Claude, OpenRouter), OAuth de GitHub.
- Monorepo con npm workspaces (`client` + `server`).

## Cómo correrlo

1. `npm install` en la raíz (instala ambos workspaces).
2. Copiar `.env.example` a `.env` y agregar al menos una clave de
   proveedor de IA (Groq y Gemini tienen capa gratuita).
3. `npm run dev` levanta cliente y servidor en paralelo.
4. La integración con GitHub (crear repositorio, hacer push) requiere
   registrar una OAuth App propia y agregar sus credenciales al `.env`.

## Estado del proyecto

Prototipo funcional entregado en una sola integración inicial; no tiene
demo en línea ni ha recibido mantenimiento desde entonces. Sirve como
prueba de concepto de la arquitectura (agentes especializados + streaming
+ multi-proveedor de IA), no como producto terminado o mantenido de forma
activa.
