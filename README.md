# 🌾 La Granja (Herdr Farming Layout)

Layout temático interactivo y mod pixel art para [Herdr](https://herdr.app), donde cada agente de código (Claude, Gemini, Codex, etc.) se convierte en un agricultor que cuida y riega su propio bancal de cultivo en tiempo real.

![La Granja Preview](layouts/farm.svg)

---

## ✨ Características

- 🚜 **Agricultores reactivos:**
  - **Trabajando (`working`):** Los agricultores realizan diferentes labores de campo de forma variada y orgánica:
    - 💧 **Regar (`water`):** Regadera con gotas animadas cayendo sobre los bancales.
    - ⛏️ **Cavar con pala (`shovel`):** Pala de acero clavándose rítmicamente en el suelo con terrones de tierra volando.
    - 🌾 **Arar con azadón (`hoe`):** Azadón de forja abriendo surcos en la tierra y levantando nubecillas de polvo rústico.
    - Los cultivos crecen en vivo desde brotes iniciales hasta la cosecha madura según progresa la tarea.
  - **Herramientas rotas y accidentes (`broken`):**
    - Si un agente se bloquea (`blocked`) o tiene un traspié faenando, ¡su herramienta se rompe cómicamente!
    - **Pala rota:** Mango de madera partido en dos con astillas; el granjero sujeta el cabo mientras la hoja de acero queda encallada contra una roca con chispas (`💥`).
    - **Azadón quebrado:** La cabeza de forja sale despedida al surco con chispas (`⚡`).
    - **Regadera con fuga:** Regadera abollada en el suelo y charco de agua derramada a los pies.
    - Animación de susto: ojos desorbitados, boca abierta en shock (`O`), temblor y gota de sudor (`💦`).
  - **Completado (`done`):** Celebración con brazos alzados y lluvia de confeti dorado sobre el huerto cosechado.
  - **Bocadillos de diálogo reactivos:** Diálogos contextuales según la herramienta (`¡PALA ROTA!`, `¡AZADÓN ROTO!`, `¡SIN AGUA!`, `¡SOCORRO!`).
  - **En reposo (`idle`):** Descansan tomando sidra caliente o echando una siesta en la zona de fardos de heno (*Hay Lounge*).
- 🌽 **100% Huertos de cultivo:** Bancales elevados con cosechas generadas dinámicamente y variadas (zanahorias, calabazas, remolachas, lavanda, berenjenas, pimientos, etc.).
- 🏷️ **Placas de identificación claras:** 2 líneas legibles por bancal (Línea 1: Proyecto/Espacio, Línea 2: Agente/Tarea).
- 🪙 **Panel de telemetría y costes estilo cartel de madera rústica:**
  - Ubicado junto al establo de madera.
  - Conmutador interactivo `[Hoy]` y `[Sem]` para alternar entre el resumen de tokens diario y semanal.
  - Contador de tokens y coste acumulado en USD.
  - Desglose visual por modelos (Flash, Neon, Hydrogen, Pro, Qwen local).
  - Recálculo en segundo plano cada 15 minutos sin ralentizar la interfaz.
- 🕒 **Ciclo día/noche y reloj de establo:** El cielo, el sol/luna y la iluminación de las linternas cambian según la hora local.
- 🐕 **Perro guardián:** Pasea tranquilamente por el camino de tierra.

---

## 📁 Estructura del repositorio

```text
herdr-farming-layout/
├── layouts/
│   ├── farm.json             # Definición del layout de Herdr
│   └── farm.svg              # Icono / preview visual del layout
└── mods/
    └── farm/
        ├── mod.json          # Registro del mod en Herdr
        ├── main.js           # Lógica GPUI reactiva y renderizado
        ├── art.js            # Arte vectorial y sprites pixel art
        ├── compute_stats.cjs # Agregador de telemetría y precios de tokens
        └── jsconfig.json     # Configuración JS/IDE
```

---

## 🚀 Instalación en Herdr

1. **Copiar los archivos en la configuración de Herdr:**

```bash
# Crear carpetas si no existen
mkdir -p ~/.config/herdr-app/layouts ~/.config/herdr-app/mods

# Copiar el layout
cp -r layouts/* ~/.config/herdr-app/layouts/

# Copiar el mod
cp -r mods/farm ~/.config/herdr-app/mods/
```

2. **Abrir Herdr:**
   - Pulsa `Cmd + K` (o la paleta de comandos) y selecciona **Layouts**.
   - Elige **La Granja**.
