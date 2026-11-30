const menu = document.querySelector(".menu");
const nav = document.querySelector("#nav");
const mobile = matchMedia("(max-width: 700px)");
const navLinks = [...nav.querySelectorAll(".nav-link")];

function setMenu(open) {
  nav.hidden = mobile.matches && !open;
  menu.setAttribute("aria-expanded", String(mobile.matches && open));
}

setMenu(false);
mobile.addEventListener("change", () => setMenu(false));
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") === "false"));
nav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});

const sections = navLinks.map((link) => document.querySelector(link.hash));
let pendingScroll = false;
function updateNavigation() {
  const offset = document.querySelector(".header").offsetHeight + 48;
  const index = sections.findLastIndex((section) => section.getBoundingClientRect().top <= offset);
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const current = atBottom ? sections.length - 1 : Math.max(0, index);
  navLinks.forEach((link, position) => {
    if (position === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  pendingScroll = false;
}
updateNavigation();
addEventListener("scroll", () => {
  if (pendingScroll) return;
  pendingScroll = true;
  requestAnimationFrame(updateNavigation);
}, { passive: true });
addEventListener("resize", updateNavigation);

const copy = document.querySelector("#copy");
const email = document.querySelector(".email");
const copyStatus = document.querySelector("#copy-status");
let copyTimeout;
copy.addEventListener("click", async () => {
  clearTimeout(copyTimeout);
  try {
    if (!navigator.clipboard) throw new Error("Clipboard unavailable");
    await navigator.clipboard.writeText(email.textContent.trim());
    copy.textContent = "Copied!";
    copyStatus.textContent = "Email address copied.";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyStatus.textContent = "Email selected. Press Ctrl+C or use your device’s Copy command.";
  }
  copyTimeout = setTimeout(() => {
    copy.textContent = "Copy email";
    copyStatus.textContent = "";
  }, 3800);
});

document.querySelector("#year").textContent = new Date().getFullYear();

const inquiry = document.querySelector('#inquiry-form');
const inquiryStatus = document.querySelector('#inquiry-status');
const manualCopy = document.querySelector('#manual-copy');
const inquiryOutput = document.querySelector('#inquiry-output');

function composeInquiry() {
  const data = new FormData(inquiry);
  const name = data.get('name').trim();
  const address = data.get('email').trim();
  const subject = data.get('subject').trim();
  const message = data.get('message').trim();
  const body = `Hi Benedict,\n\n${message}\n\n${name}\n${address}`;
  return { subject, body, text: `To: ${email.textContent.trim()}\nSubject: ${subject}\n\n${body}` };
}

inquiry.addEventListener('submit', event => {
  event.preventDefault();
  if (!inquiry.reportValidity()) return;
  const draft = composeInquiry();
  const url = `mailto:${email.textContent.trim()}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
  window.location.href = url;
  inquiryStatus.textContent = 'Email draft prepared. If your email app didn’t open, use Copy message and email me directly.';
});

document.querySelector('#copy-inquiry').addEventListener('click', async () => {
  if (!inquiry.reportValidity()) return;
  const draft = composeInquiry();
  try {
    if (!navigator.clipboard) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(draft.text);
    manualCopy.hidden = true;
    inquiryStatus.textContent = 'Message copied. Paste it into your email app to send it to Benedict.';
  } catch {
    inquiryOutput.value = draft.text;
    manualCopy.hidden = false;
    inquiryOutput.focus();
    inquiryOutput.select();
    inquiryStatus.textContent = 'Automatic copying is unavailable. Your message is selected below; use your device’s Copy command.';
  }
});

inquiry.addEventListener('reset', () => {
  inquiryStatus.textContent = '';
  manualCopy.hidden = true;
  inquiryOutput.value = '';
});
inquiry.addEventListener('input', () => {
  inquiryStatus.textContent = '';
  manualCopy.hidden = true;
});
