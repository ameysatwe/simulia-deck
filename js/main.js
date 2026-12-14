/* Starts reveal.js once every feature script has loaded */
Reveal.initialize({
  hash: false, history: false, controls: true, progress: true, slideNumber: "c/t",
  center: false, width: 1280, height: 720, margin: 0.02, transition: "slide"
}).then(() => window.runLeo());
