/* All slide content for the interactive pieces. Edit here, not in the feature files. */
window.DECK = {
  // Career map (slide 3). s/e are fractional years; row:1 puts a bar on the upper track.
  roles: [
 {n:"Pune Univ",t:"BE Mechanical Engineering",l:"Pune, India",s:2017.0,e:2021.42,c:"#7c9e87",d:"2017 to May 2021",b:["Bachelor of Engineering in Mechanical Engineering, Savitribai Phule Pune University","Foundation in mechanical systems, structural analysis, thermodynamics, and manufacturing processes, directly relevant to simulation domains"],k:["Mechanical Engineering","Structural analysis","Thermodynamics","Manufacturing"],row:1},
 {n:"VLabs IIT-B",t:"DevOps Intern",l:"IIT Bombay · Remote",s:2021.0,e:2021.5,c:"#5a7d8e",d:"January to June 2021",b:["Managed CI/CD pipelines for a portfolio of 200 lab experiments at VLABS, IIT Bombay","Orchestrated design, development, and management of CI/CD pipelines using Docker images, achieving 30% faster deployment time and eliminating release errors"],k:["CI/CD","Docker","DevOps","Linux"]},
 {n:"Google",t:"Software Engineer (Contractor)",l:"Remote",s:2021.5,e:2022,c:"#6b8fd6",d:"July 2021 to Dec 2021",b:["Developed automated validation systems in Python and Java for high-scale mobile platforms, improving release quality for services handling millions of requests","Integrated automated testing into CI/CD pipelines on Linux infrastructure, enabling faster and safer deployments"],k:["Python","Java","CI/CD","Linux"]},
 {n:"Dassault Systèmes",t:"Software Engineer Specialist",l:"Pune, India",s:2022,e:2023.67,c:"#1f2937",d:"Dec 2021 to Aug 2023",b:["Implemented material property definitions in the Material Definition app after CAA training. First feature, owned from interface design to .inp output","Extended the Mechanical Scenario app with a new load type and a new boundary condition, with end-to-end ownership on both","For every feature: responsible for the full chain, from feature file and UI to making the Abaqus .inp file match the spec","Resolved critical and severe incident reports on load glyph rendering. Saw firsthand what a wrong load definition costs a simulation engineer"],k:["C++","CAA framework","Abaqus .inp","Simulation pre-processor","Incident resolution"]},
 {n:"Northeastern",t:"MS Computer Software Engineering",l:"Boston, MA",s:2023.67,e:2026,c:"#94a3b8",d:"Sept 2023 to Dec 2025",b:["Coursework: Advanced Big Data Applications and Indexing, Data Structures and Algorithms, Distributed Systems","Built FutureHire: AI-powered job portal using Gemini AI, React and Node.js with LLM-driven job matching and OAuth-based auth"],k:["Search indexing","Distributed systems","Gemini AI","React","Node.js"],row:1},
 {n:"Philips co-op",t:"Software Test Engineer Co-op",l:"Cambridge, MA",s:2025,e:2025.67,c:"#2558C9",d:"Jan 2025 to Aug 2025",b:["Built an AI-powered test generation assistant using Azure OpenAI that converts functional requirements into executable Gherkin test scenarios, turning a manual authoring step into a prompt-driven, automated task","Designed the RAG pipeline with Azure AI Search to ground LLM output in project requirements, applying prompt engineering to produce structured, review-ready scenarios","Reduced manual test authoring time and accelerated CI cycles by integrating AI-generated scenarios into C# and Azure DevOps validation pipelines","Performed root cause analysis of intermittent system failures by analyzing logs and network behavior, improving signal-to-noise ratio and reducing false negatives in CI"],k:["Azure OpenAI","Azure AI Search","RAG","Prompt Engineering","C#","Azure DevOps"]},
 {n:"Philips",t:"Software Engineer (Contractor)",l:"Cambridge, MA",s:2026.5,e:2027,c:"#1e4fa8",d:"July 2026 to present",b:["Testing and validating a distributed clinical monitoring analytics framework on Kubernetes, verifying custom algorithms run correctly against real-time patient input data","Validating deployments delivered through ArgoCD and infrastructure provisioned with Crossplane and Terraform, ensuring consistent, reliable releases across environments","Developing automated validation tests in C# for framework services and their integration with downstream healthcare data systems"],k:["Kubernetes","ArgoCD","Crossplane","Terraform","C#"]}
],

  // Pipeline replay (slide 6). Illustrative, made-up requirements.
  requirements: [
 {q:"Alarm on high heart rate",req:"REQ-12: The monitor shall raise an alarm within 10 s when heart rate exceeds the configured upper limit.",ctx:["REQ-12 thresholds are configured per patient","REQ-31 alarms must be acknowledged by a clinician","Glossary: upper limit, default 120 bpm"],
  g:`<span class="k">Feature:</span> High heart rate alarm
  <span class="k">Scenario:</span> Alarm raised above upper limit
    <span class="k">Given</span> a patient with upper limit <span class="c">120</span> bpm
    <span class="k">When</span> heart rate reads <span class="c">135</span> bpm
    <span class="k">Then</span> an alarm is raised within <span class="c">10</span> seconds
  <span class="k">Scenario:</span> No alarm at the limit
    <span class="k">Given</span> a patient with upper limit <span class="c">120</span> bpm
    <span class="k">When</span> heart rate reads <span class="c">120</span> bpm
    <span class="k">Then</span> no alarm is raised`},
 {q:"Export session report",req:"REQ-40: A user shall export a monitoring session as a report containing all recorded vitals.",ctx:["REQ-40 report formats: PDF","REQ-41 export requires an authenticated user","Glossary: session, a continuous recording"],
  g:`<span class="k">Feature:</span> Session report export
  <span class="k">Scenario:</span> Authenticated user exports a report
    <span class="k">Given</span> a signed-in user with a completed session
    <span class="k">When</span> they export the session
    <span class="k">Then</span> a PDF report with all recorded vitals is created
  <span class="k">Scenario:</span> Export blocked when signed out
    <span class="k">Given</span> no signed-in user
    <span class="k">When</span> an export is requested
    <span class="k">Then</span> the export is refused`},
 {q:"Reconnect after signal loss",req:"REQ-55: The device shall resume streaming within 30 s after a lost connection is restored.",ctx:["REQ-55 buffered data is sent after reconnect","REQ-56 a signal-loss banner shows while offline","Glossary: streaming, live data to the server"],
  g:`<span class="k">Feature:</span> Reconnect after signal loss
  <span class="k">Scenario:</span> Streaming resumes after reconnect
    <span class="k">Given</span> a device streaming vitals
    <span class="k">And</span> the connection is lost
    <span class="k">When</span> the connection is restored
    <span class="k">Then</span> streaming resumes within <span class="c">30</span> seconds
    <span class="k">And</span> buffered data is sent`}
],
  pipelineSteps: ["1 Retrieve","2 Build prompt","3 Generate","4 Validate"],

  // Leo concept (slide 9). E in Pa, Y (yield) in Pa.
  materials: {steel:{E:200e9,Y:250e6,n:"Structural steel"},aluminum:{E:69e9,Y:276e6,n:"Aluminum 6061-T6"},titanium:{E:116e9,Y:880e6,n:"Titanium Ti-6Al-4V"}},
  presets: ["steel cantilever, 1 m long, 50x100 mm section, 500 N tip load","aluminum simply supported beam, 2 m, 40x80 mm, 3 kN at midspan","titanium cantilever 750 mm, 20x40 mm, 1.2 kN tip load"],

  // Poll (slide 11)
  pollOptions: ["Defining boundary conditions and loads","Assigning materials and sections","Meshing choices","Picking the right analysis step and solver settings","Checking results make physical sense"]
};
