# CARDNOVAPRO — AI UPDATE GOVERNANCE V1

## Regla

La IA puede detectar, analizar y proponer mejoras.
No puede desplegar cambios críticos por sí sola.

## Pipeline de actualización

1. Descubrimiento
2. Evidencia
3. Evaluación
4. RFC
5. Prototipo
6. Sandbox
7. QA
8. Seguridad
9. Aprobación
10. Preview
11. Producción
12. Monitoreo
13. Retroceso si falla

## RFC obligatorio

Cada actualización debe responder:
- Qué cambia.
- Por qué.
- Para quién.
- Qué problema resuelve.
- Qué dependencia crea.
- Qué puede romper.
- Cómo se prueba.
- Cómo se revierte.
- Qué métrica debe mejorar.

## Tipos de actualización

Patch
Corrección de bug.

Minor
Nueva función compatible.

Major
Cambio de arquitectura o comportamiento.

Experimental
Feature flag, beta o laboratorio.

## Feature flags

Toda función nueva de IA relevante debe poder:
- activarse por cliente
- desactivarse
- probarse en beta
- limitarse por plan
- medirse

## Regla de rollback

Toda actualización debe tener ruta de reversión antes de publicar.
