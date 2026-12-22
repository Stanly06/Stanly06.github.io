"""Build Stanly Fernández CV (EN/ES) as HTML, printed to PDF with Chromium: python build_cv.py <out_dir>"""
import sys, pathlib, html

PLATFORM = "https://stanly06.github.io/rd-intelligence/"
CONTACT = [("sffernandez06@gmail.com", "mailto:sffernandez06@gmail.com"),
           ("linkedin.com/in/stanly-fernandez-data", "https://www.linkedin.com/in/stanly-fernandez-data/"),
           ("github.com/Stanly06", "https://github.com/Stanly06"),
           ("stanly06.github.io", "https://stanly06.github.io/")]

CV = {
"en": dict(
  file="Stanly_Fernandez_CV_EN.pdf", lang="en",
  title="Data Analyst | Business Intelligence | Industrial Engineer",
  location="Santiago de los Caballeros, Dominican Republic",
  h=dict(summary="Professional Summary", skills="Technical Skills", exp="Professional Experience", proj="Personal Projects", edu="Education", cert="Certifications", share="Knowledge Sharing"),
  summary="Data Analyst and Industrial Engineer with 7+ years of experience in manufacturing operations, turning production and quality data into KPIs, reports and dashboards that support management decisions. Skilled in Power BI, DAX, Power Query, SQL, Python and Excel. Growing into data engineering through personal projects: about a year and a half building data pipelines in Databricks with PySpark and Delta Lake, outside of my job. Google Data Analytics and Google Business Intelligence certified, with an MBA and a Master's in Big Data & Business Intelligence.",
  skills=[("Business Intelligence","Power BI, DAX, Power Query, Data Modeling, KPI Design, Dashboard Development, Data Visualization, Advanced Excel"),
          ("Data Engineering (personal projects)","Databricks, PySpark, Spark SQL, Delta Lake (MERGE), Auto Loader, Medallion Architecture (Bronze, Silver, Gold), Unity Catalog, ETL Pipelines, Lakeflow Jobs (Databricks Jobs), REST API Ingestion, Data Profiling, Data Quality Validation"),
          ("SQL & Programming","SQL (PostgreSQL), JOINs, CTEs, Window Functions, Subqueries, Python (pandas, NumPy, Matplotlib), JavaScript (Chart.js), Git, GitHub"),
          ("Cloud","Azure Databricks, Azure Data Lake, Microsoft Fabric (in training)"),
          ("Operations & Quality","Six Sigma, Kaizen, 5S, Quality Control (DPU, CPK), Root Cause Analysis, Production Planning, SAP"),
          ("Languages","Spanish (Native), English (Intermediate, B1 to B2)")],
  jobs=[("Quality Control & Production Assistant","CdF Domitab SA","Santiago de los Caballeros, Dominican Republic","Feb 2023 – Present",[
          "Lead the production team of the tobacco selection area: organize the staff, assign daily tasks and control the output, yield and quality of the selected tobacco.",
          "Coordinate with supervisors and production assistants the wrapper and selection, pile fermentation, stemming and re-sorting, packing and inventory areas, with about 400 workers under indirect supervision.",
          "Track work in progress (WIP), inventories, labor hours and yields, and prepare daily production reports by area and module with Excel and macros for the production manager.",
          "Conduct quality audits by tobacco variety, prepare samples for external clients and monitor classification and packing; present findings to management, finance and senior stakeholders.",
          "Analyzed production data to identify bottlenecks, supporting process adjustments that improved throughput by approximately 15%.",
          "Developed Power BI dashboards and informational reports for production and finance, cutting manual reporting time by 30%.",
          "Worked with IT to automate data collection across 4 production modules, replacing error-prone manual inputs and improving data reliability."]),
        ("Production Team Leader","La Aurora Cigars","Santiago de los Caballeros, Dominican Republic","Nov 2021 – Feb 2023",[
          "Analyzed production scheduling data to optimize line balancing, identifying supply gaps 48 hours in advance and reducing material shortages by approximately 25%.",
          "Led and coordinated teams in the primary process area (classification, fermentation, stemming and selection), managing the weekly production schedule and material supply to the cigar-making area.",
          "Applied Six Sigma, Kaizen and 5S, supported by data analysis, to standardize quality checkpoints and reduce process waste.",
          "Tracked and reported weekly production KPIs to operations management, enabling data-driven staffing and throughput decisions that improved weekly output targets by 10–15%."]),
        ("Quality Auditor","La Aurora Cigars","Guazumal, Tamboril, Dominican Republic","May 2018 – Nov 2021",[
          "Collected and analyzed quality samples across production stages, calculating DPU and CPK metrics to monitor process performance and detect early defect trends.",
          "Developed structured quality reports with Six Sigma tools, identifying root causes of recurring defects and contributing to process improvements that reduced defect rates by over 18%.",
          "Maintained quality databases and enforced data integrity across inspection records, enabling consistent trend analysis and audit readiness."])],
  projects=[("RD Economic & Financial Intelligence Platform","Databricks, PySpark, Auto Loader, Delta Lake, Unity Catalog, Lakeflow Jobs, Power BI","2026",
          ("Live platform: stanly06.github.io/rd-intelligence", PLATFORM, "Video: youtu.be/-aDD3cYoCOU", "https://youtu.be/-aDD3cYoCOU", "GitHub repository", "https://github.com/Stanly06/rd-economic-financial-intelligence"),[
          "Built an end-to-end Databricks lakehouse that integrates 6 official Dominican sources (Central Bank exchange rate since 1991, CPI and family basket, MICM fuel, Pro Consumidor, MEM electricity and Agriculture market prices) into Bronze, Silver and Gold Delta tables.",
          "Automated file acquisition from the national open-data portal API (datos.gob.do) and institutional sites into an append-only archive, with incremental, exactly-once ingestion using Auto Loader and SHA-256 file lineage.",
          "Enforced data-quality rules with rejected-record logging and reconciliation checks; Gold KPIs match officially published values (e.g., 5,550 of 5,550 monthly CPI changes).",
          "Orchestrated 26 tasks in 6 parallel chains with a weekly Lakeflow Job and published the results in a bilingual (ES/EN) web platform and a Power BI report."]),
        ("MLB Performance Intelligence Platform","Databricks, PySpark, Delta Lake, Lakeflow Jobs, scikit-learn","2026",
          ("Live platform: stanly06.github.io/mlb-intelligence","https://stanly06.github.io/mlb-intelligence/?lang=en","Video: youtu.be/9-r3s-l7B14","https://youtu.be/9-r3s-l7B14","GitHub repository","https://github.com/Stanly06/MLB-Daily-Games-ETL-Pipeline"),[
          "Built a Databricks lakehouse on the MLB Stats API (7,400+ games, 2024–2026) with Auto Loader and incremental Delta MERGE through Bronze, Silver and Gold: team, player and country KPIs.",
          "Wrote 14 data-quality checks; records and runs reconcile 90 of 90 with official MLB standings.",
          "Trained a win-probability model (56.0% accuracy vs 52.9% baseline on an unseen season) and orchestrated a daily 13-task Lakeflow Job that refreshes a bilingual website."]),
        ("Road Safety Intelligence: DIGESETT Traffic Violations","Power BI, DAX, Power Query, Star Schema, Python","2026",
          ("Interactive report: stanly06.github.io/digesett","https://stanly06.github.io/digesett/","Video: youtu.be/H1DxS_GsQvc","https://youtu.be/H1DxS_GsQvc","GitHub repository","https://github.com/Stanly06/digesett-road-safety-intelligence"),[
          "Built a 6-page Power BI report on 13.3 million official DIGESETT traffic violations (2018–2026) and road deaths (2016–2025) that answers 12 documented business questions on trends, top violations, seasonality and fatalities, to guide prevention campaigns.",
          "Transformed wide Excel files in Power Query (unpivot, unpublished months vs real zeros) and mapped 145 raw violation names to 106 canonical types; designed a constellation star schema with two fact tables and a shared date dimension.",
          "Wrote 86 DAX measures that compare only equivalent periods (2026 YoY −17.2% instead of a misleading −36.2%) and validated every yearly total and 56 measures against an independent Python calculation.",
          "Documented the BRD, business questions and insights (e.g., no-helmet violations = 27.2% of the total; Top 10 types = 74.8%), data dictionary and DAX catalog; versioned as PBIP in Git."]),
        ("Netflix Content Intelligence","Power BI, DAX, Power Query, Star Schema, Python","2026",
          ("Interactive report: stanly06.github.io/netflix","https://stanly06.github.io/netflix/","Video: youtu.be/ntaK5z9Tbg0","https://youtu.be/ntaK5z9Tbg0","GitHub repository","https://github.com/Stanly06/netflix-content-intelligence-powerbi"),[
          "Modeled 7,787 Netflix titles into a star schema with 4 bridge tables for multi-value fields (country, genre, director, cast), so country and genre counts are not inflated by combined text values.",
          "Built a 2-page Power BI report versioned as PBIP (TMDL + PBIR) with 29 DAX measures, a choropleth map, a weekday × month heatmap and Top 10 rankings, plus a web version where every chart cross-filters the rest.",
          "Surfaced findings such as 29% of titles added on a Friday (2× Thursday) and India at 92% movies vs South Korea at 74% series."]),
        ("SQL Analytics: Music Store and Netflix Catalog","PostgreSQL","",("github.com/Stanly06","https://github.com/Stanly06"),[
          "Answered 11 business questions on an 11-table music store database using JOINs, subqueries, CTEs, ROW_NUMBER() and recursive CTEs.",
          "Answered 15 business questions on 8,800+ Netflix titles using CTEs, RANK() and string functions (STRING_TO_ARRAY, UNNEST, SPLIT_PART)."])],
  edu=["MBA + Master's in Big Data & Business Intelligence | ENEB Barcelona (Universidad Isabel I) | Jun 2023 – Jun 2026",
       "Specialization in Project Management and Innovation | ENEB | Oct 2025 – May 2026",
       "B.S. Industrial Engineering | Universidad Autónoma de Santo Domingo (UASD) | 2014 – 2021"],
  certs=["Google Business Intelligence and Google Data Analytics Professional Certificates – Google / Coursera",
         "Data Science with Python · Professional Course in Forecasting Methods: Calculations & Interpretation · EF SET English (B1)",
         "In progress: Microsoft PL-300 Power BI Data Analyst; Databricks Certified Data Engineer Associate; Microsoft Fabric Data Engineering"],
  share=("Author of a Databricks DE Associate study guide, a 100-question Power BI interview guide and project videos on YouTube (", "youtube.com/@stanlyfernandez2887", ")."),
),
"es": dict(
  file="Stanly_Fernandez_CV_ES.pdf", lang="es",
  title="Analista de Datos | Business Intelligence | Ingeniero Industrial",
  location="Santiago de los Caballeros, República Dominicana",
  h=dict(summary="Perfil Profesional", skills="Habilidades Técnicas", exp="Experiencia Profesional", proj="Proyectos Personales", edu="Educación", cert="Certificaciones", share="Divulgación"),
  summary="Analista de Datos e Ingeniero Industrial con más de 7 años de experiencia en operaciones de manufactura, convirtiendo datos de producción y calidad en KPIs, reportes y dashboards que apoyan las decisiones de la gerencia. Dominio de Power BI, DAX, Power Query, SQL, Python y Excel. En crecimiento hacia la ingeniería de datos con proyectos personales: cerca de un año y medio construyendo pipelines en Databricks con PySpark y Delta Lake, fuera de mi empleo. Certificado en Google Data Analytics y Google Business Intelligence; con MBA y Máster en Big Data y Business Intelligence.",
  skills=[("Business Intelligence","Power BI, DAX, Power Query, Modelado de Datos, Diseño de KPIs, Desarrollo de Dashboards, Visualización de Datos, Excel Avanzado"),
          ("Ingeniería de Datos (proyectos personales)","Databricks, PySpark, Spark SQL, Delta Lake (MERGE), Auto Loader, Arquitectura Medallion (Bronze, Silver, Gold), Unity Catalog, Pipelines ETL, Lakeflow Jobs (Databricks Jobs), Ingesta desde API REST, Perfilado de Datos, Validación de Calidad de Datos"),
          ("SQL y Programación","SQL (PostgreSQL), JOINs, CTEs, Funciones de Ventana, Subconsultas, Python (pandas, NumPy, Matplotlib), JavaScript (Chart.js), Git, GitHub"),
          ("Nube","Azure Databricks, Azure Data Lake, Microsoft Fabric (en formación)"),
          ("Operaciones y Calidad","Six Sigma, Kaizen, 5S, Control de Calidad (DPU, CPK), Análisis de Causa Raíz, Planificación de la Producción, SAP"),
          ("Idiomas","Español (nativo), Inglés (intermedio, B1 a B2)")],
  jobs=[("Asistente de Control de Calidad y Producción","CdF Domitab SA","Santiago de los Caballeros, República Dominicana","Feb 2023 – Actualidad",[
          "Lidero el equipo de producción del área de selección de tabaco: organizo al personal, asigno las tareas diarias y controlo la producción, el rendimiento y la calidad del tabaco seleccionado.",
          "Coordino con supervisores y auxiliares las áreas de capa y selección, fermentación en troja, despalillado y resago, empaque e inventario, con unas 400 personas bajo supervisión indirecta.",
          "Controlo la producción en proceso (WIP), los inventarios, las horas trabajadas y los rendimientos, y elaboro reportes diarios por área y módulo con Excel y macros para el gerente de producción.",
          "Realizo auditorías de calidad por variedad de tabaco, preparo muestras para clientes externos y superviso la clasificación y el empaque; presento los hallazgos a gerencia, finanzas y alta dirección.",
          "Analicé datos de producción para identificar cuellos de botella, apoyando ajustes que mejoraron el rendimiento cerca de 15%.",
          "Desarrollé dashboards y reportes informativos en Power BI para producción y finanzas, reduciendo 30% el tiempo de reportes manuales.",
          "Trabajé con TI para automatizar la captura de datos en 4 módulos de producción, reemplazando registros manuales propensos a errores y mejorando la confiabilidad de los datos."]),
        ("Líder de Producción","La Aurora Cigars","Santiago de los Caballeros, República Dominicana","Nov 2021 – Feb 2023",[
          "Analicé datos de programación de la producción para optimizar el balanceo de líneas, detectando faltantes con 48 horas de anticipación y reduciendo cerca de 25% la falta de materiales.",
          "Lideré y coordiné equipos en el área de proceso primario (clasificación, fermentación, despalillado y selección), gestionando el programa semanal de producción y el abastecimiento al área de elaboración de cigarros.",
          "Apliqué Six Sigma, Kaizen y 5S, apoyado en análisis de datos, para estandarizar puntos de control de calidad y reducir desperdicios.",
          "Reporté KPIs semanales de producción a la gerencia de operaciones, apoyando decisiones de personal y rendimiento que subieron 10–15% las metas semanales de producción."]),
        ("Auditor de Calidad","La Aurora Cigars","Guazumal, Tamboril, República Dominicana","May 2018 – Nov 2021",[
          "Recolecté y analicé muestras de calidad en las etapas de producción, calculando DPU y CPK para medir el desempeño del proceso y detectar tendencias de defectos a tiempo.",
          "Elaboré reportes de calidad con herramientas Six Sigma, identificando causas raíz de defectos recurrentes y contribuyendo a mejoras que redujeron más de 18% la tasa de defectos.",
          "Mantuve las bases de datos de calidad y aseguré la integridad de los registros de inspección, permitiendo análisis de tendencias y preparación para auditorías."])],
  projects=[("RD Economic & Financial Intelligence Platform","Databricks, PySpark, Auto Loader, Delta Lake, Unity Catalog, Lakeflow Jobs, Power BI","2026",
          ("Plataforma en vivo: stanly06.github.io/rd-intelligence", PLATFORM + "?lang=es", "Video: youtu.be/-aDD3cYoCOU", "https://youtu.be/-aDD3cYoCOU", "Repositorio en GitHub", "https://github.com/Stanly06/rd-economic-financial-intelligence"),[
          "Construí un lakehouse de punta a punta en Databricks que integra 6 fuentes oficiales dominicanas (tasa de cambio del Banco Central desde 1991, IPC y canasta familiar, combustibles del MICM, Pro Consumidor, electricidad del MEM y precios de mercado del Ministerio de Agricultura) en tablas Delta Bronze, Silver y Gold.",
          "Automaticé la descarga de archivos desde la API del portal de datos abiertos (datos.gob.do) y los sitios de las instituciones hacia un archivo histórico que no se sobrescribe, con ingesta incremental exactamente una vez mediante Auto Loader y trazabilidad SHA-256 por archivo.",
          "Apliqué reglas de calidad de datos con registro de rechazados y conciliaciones; los KPIs de Gold coinciden con los valores oficiales publicados (ej. 5,550 de 5,550 variaciones mensuales del IPC).",
          "Orquesté 26 tareas en 6 cadenas paralelas con un Job semanal de Lakeflow y publiqué los resultados en una plataforma web bilingüe (ES/EN) y un reporte de Power BI."]),
        ("MLB Performance Intelligence Platform","Databricks, PySpark, Delta Lake, Lakeflow Jobs, scikit-learn","2026",
          ("Plataforma en vivo: stanly06.github.io/mlb-intelligence","https://stanly06.github.io/mlb-intelligence/?lang=es","Video: youtu.be/9-r3s-l7B14","https://youtu.be/9-r3s-l7B14","Repositorio en GitHub","https://github.com/Stanly06/MLB-Daily-Games-ETL-Pipeline"),[
          "Construí un lakehouse en Databricks sobre la API de MLB (7,400+ juegos, 2024–2026) con Auto Loader y MERGE incremental en Bronze, Silver y Gold: KPIs de equipos, jugadores y países.",
          "Escribí 14 controles de calidad; récord y carreras coinciden 90 de 90 con las posiciones oficiales de MLB.",
          "Entrené un modelo de victoria (56.0% de acierto vs 52.9% base en una temporada no vista) y orquesté un Job diario de 13 tareas que actualiza una web bilingüe."]),
        ("Road Safety Intelligence: Infracciones de Tránsito DIGESETT","Power BI, DAX, Power Query, Modelo Estrella, Python","2026",
          ("Reporte interactivo: stanly06.github.io/digesett","https://stanly06.github.io/digesett/","Video: youtu.be/H1DxS_GsQvc","https://youtu.be/H1DxS_GsQvc","Repositorio en GitHub","https://github.com/Stanly06/digesett-road-safety-intelligence"),[
          "Construí un reporte de Power BI de 6 páginas sobre 13.3 millones de infracciones oficiales de la DIGESETT (2018–2026) y fallecimientos viales (2016–2025) que responde 12 preguntas de negocio documentadas (tendencias, principales infracciones, estacionalidad y fallecimientos) para priorizar campañas de prevención.",
          "Transformé Excel anchos en Power Query (despivoteo; meses no publicados vs ceros reales), mapeé 145 nombres a 106 tipos canónicos y diseñé un modelo estrella de constelación (2 tablas de hechos, 1 dimensión de fechas).",
          "Escribí 86 medidas DAX que comparan solo periodos equivalentes (2026: −17.2%, no un engañoso −36.2%) y validé cada total anual y 56 medidas con Python.",
          "Documenté el BRD, las preguntas de negocio e insights (no usar casco = 27.2% del total; Top 10 = 74.8%), el diccionario de datos y el catálogo DAX; versionado como PBIP en Git."]),
        ("Netflix Content Intelligence","Power BI, DAX, Power Query, Modelo Estrella, Python","2026",
          ("Reporte interactivo: stanly06.github.io/netflix","https://stanly06.github.io/netflix/","Video: youtu.be/ntaK5z9Tbg0","https://youtu.be/ntaK5z9Tbg0","Repositorio en GitHub","https://github.com/Stanly06/netflix-content-intelligence-powerbi"),[
          "Modelé 7,787 títulos de Netflix en un modelo estrella con 4 tablas puente para los campos con varios valores (país, género, director y reparto), evitando conteos inflados por textos combinados.",
          "Construí un reporte de Power BI de 2 páginas versionado como PBIP (TMDL + PBIR) con 29 medidas DAX, mapa coroplético, mapa de calor día × mes y rankings Top 10, más una versión web donde cada gráfico filtra a los demás.",
          "Identifiqué hallazgos como que el 29% de los títulos llega un viernes (casi el doble que el jueves) y que India es 92% películas frente al 74% de series de Corea del Sur."]),
        ("Análisis SQL: Tienda de Música y Catálogo de Netflix","PostgreSQL","",("github.com/Stanly06","https://github.com/Stanly06"),[
          "Respondí 11 preguntas de negocio sobre una base de datos de 11 tablas (JOINs, subconsultas, ROW_NUMBER(), CTEs recursivos) y 15 sobre más de 8,800 títulos de Netflix (CTEs, RANK() y funciones de texto)."])],
  edu=["MBA + Máster en Big Data y Business Intelligence | ENEB, Escuela de Negocios Europea de Barcelona (Universidad Isabel I) | Jun 2023 – Jun 2026",
       "Especialización en Gestión e Innovación de Proyectos | ENEB, Escuela de Negocios Europea de Barcelona | Oct 2025 – May 2026",
       "Ingeniería Industrial | Universidad Autónoma de Santo Domingo (UASD) | 2014 – 2021"],
  certs=["Google Business Intelligence y Google Data Analytics Professional Certificates – Google / Coursera",
         "Data Science with Python · Curso Profesional en Métodos de Pronósticos · EF SET English (B1)",
         "En preparación: PL-300 Power BI Data Analyst · Databricks Data Engineer Associate · Microsoft Fabric Data Engineering"],
  share=("Autor de una guía de estudio para Databricks Data Engineer Associate, una guía de 100 preguntas de entrevista de Power BI y videos explicativos de proyectos en YouTube (", "youtube.com/@stanlyfernandez2887", ")."),
)}

CSS = """
@page{size:Letter;margin:0.35in 0.5in 0.35in 0.5in}
*{box-sizing:border-box}
body{font-family:Carlito,Calibri,"Liberation Sans",sans-serif;font-size:10pt;line-height:1.17;color:#1a1a1a;margin:0}
a{color:inherit;text-decoration:none}
a.u{color:#1F3864;text-decoration:underline;text-decoration-color:#9fb1d0}
header{text-align:center;margin-bottom:4pt}
h1{font-size:19pt;color:#1F3864;margin:0;letter-spacing:.02em}
.title{font-weight:700;font-size:11pt;margin:1pt 0}
.contact{font-size:9pt;color:#333}
h2{font-size:10.4pt;color:#1F3864;text-transform:uppercase;margin:6pt 0 2.5pt;padding-bottom:1.5pt;border-bottom:1.3pt solid #1F3864;letter-spacing:.02em}
p{margin:0}
ul{margin:1pt 0 0;padding-left:13pt}
li{margin:0 0 .6pt}
.role{font-weight:700;margin-top:3pt}
.meta{font-style:italic;color:#555;font-size:9.6pt}
.link{font-size:9.6pt}
.keep{break-inside:avoid}
h2{break-after:avoid}
"""

def a(text, href, cls="u"):
    return f'<a class="{cls}" href="{html.escape(href)}">{html.escape(text)}</a>'

def page(c):
    e = html.escape
    contact = " | ".join([e(c["location"])] + [a(t, h) for t, h in CONTACT])
    out = [f'<!doctype html><html lang="{c["lang"]}"><head><meta charset="utf-8"><title>Stanly Fernández — CV</title><style>{CSS}</style></head><body>',
           f'<header><h1>STANLY FERNÁNDEZ</h1><div class="title">{e(c["title"])}</div><div class="contact">{contact}</div></header>',
           f'<h2>{e(c["h"]["summary"])}</h2><p>{e(c["summary"])}</p>',
           f'<h2>{e(c["h"]["skills"])}</h2><ul>' + "".join(f"<li><b>{e(k)}:</b> {e(v)}</li>" for k, v in c["skills"]) + "</ul>",
           f'<h2>{e(c["h"]["exp"])}</h2>']
    for role, org, loc, dates, bullets in c["jobs"]:
        out.append(f'<div class="keep"><div class="role">{e(role)} | {e(org)}</div><div class="meta">{e(loc)} | {e(dates)}</div><ul>' + "".join(f"<li>{e(b)}</li>" for b in bullets) + "</ul></div>")
    out.append(f'<h2>{e(c["h"]["proj"])}</h2>')
    for name, stack, year, links, bullets in c["projects"]:
        head = f'{e(name)} | {e(stack)}' + (f' | {e(year)}' if year else "")
        lk = " | ".join(a(links[i], links[i + 1]) for i in range(0, len(links), 2))
        out.append(f'<div class="keep"><div class="role">{head}</div><div class="link">{lk}</div><ul>' + "".join(f"<li>{e(b)}</li>" for b in bullets) + "</ul></div>")
    out.append(f'<h2>{e(c["h"]["edu"])}</h2><ul>' + "".join(f"<li>{e(x)}</li>" for x in c["edu"]) + "</ul>")
    out.append(f'<h2>{e(c["h"]["cert"])}</h2><ul>' + "".join(f"<li>{e(x)}</li>" for x in c["certs"]) + "</ul>")
    s1, link, s2 = c["share"]
    out.append(f'<div class="keep"><h2>{e(c["h"]["share"])}</h2><p>{e(s1)}{a(link, "https://www.youtube.com/@stanlyfernandez2887")}{e(s2)}</p></div></body></html>')
    return "".join(out)

if __name__ == "__main__":
    out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    for k, c in CV.items():
        (out / f"cv_{k}.html").write_text(page(c), encoding="utf-8")
        print(out / f"cv_{k}.html")
