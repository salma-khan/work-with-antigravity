// DOM Elements
const btnHello = document.getElementById('btn-hello');
const dialog = document.getElementById('hello-dialog');
const btnCloseIcon = document.getElementById('btn-close-icon');
const btnCloseAction = document.getElementById('btn-close-action');
const statClicks = document.getElementById('stat-clicks');
const statLang = document.getElementById('stat-lang');
const dialogTitle = document.getElementById('dialog-title');

// Language variants for high-fidelity interactive details
const GREETINGS = [
  { text: "Hello, Explorer!", lang: "English" },
  { text: "Bonjour, Explorateur!", lang: "French" },
  { text: "¡Hola, Explorador!", lang: "Spanish" },
  { text: "Ciao, Esploratore!", lang: "Italian" },
  { text: "Konnichiwa, Tankenka!", lang: "Japanese" },
  { text: "Namaste, Anveshak!", lang: "Hindi" },
  { text: "Hallo, Entdecker!", lang: "German" },
  { text: "Yassas, Exerevniti!", lang: "Greek" },
  { text: "Olá, Explorador!", lang: "Portuguese" },
  { text: "Hej, Udforsker!", lang: "Danish" },
  { text: "Nǐ Hǎo, Tànshuǒzhě!", lang: "Chinese" }
];

let clickCount = 0;

// Initialize Greeting
function triggerGreeting() {
  clickCount += 1;
  statClicks.textContent = clickCount;

  // Select a random greeting from the array
  const greeting = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
  dialogTitle.textContent = greeting.text;
  statLang.textContent = greeting.lang;

  // Open the dialog as a modal (mandatory for native overlay / focus trapping)
  dialog.showModal();
}

// Event Listeners for Open/Close Actions
btnHello.addEventListener('click', triggerGreeting);

btnCloseIcon.addEventListener('click', () => {
  dialog.close();
});

btnCloseAction.addEventListener('click', () => {
  dialog.close();
});

// Fallback for browsers that do not support the declarative `closedby="any"` attribute.
// This handles light-dismiss behavior by closing the dialog when clicking outside of it (the backdrop).
if (!('closedBy' in HTMLDialogElement.prototype)) {
  dialog.addEventListener('click', (event) => {
    // 1. When clicking the backdrop, the event target is the dialog element itself.
    if (event.target !== dialog) return;

    // 2. Check if the click coordinates fall within the dialog content's bounding rectangle.
    const rect = dialog.getBoundingClientRect();
    const isInsideDialogContent = (
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width
    );

    // 3. If the click occurred outside the dialog content box (on the backdrop), close the dialog.
    if (!isInsideDialogContent) {
      dialog.close();
    }
  });
}

// Log startup confirmation
console.log('Aether portal scripts initialized. Native dialog API active.');
