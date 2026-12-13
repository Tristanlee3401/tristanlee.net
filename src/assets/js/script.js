const html = document.documentElement
const button = document.getElementById('themeToggle');

document.addEventListener('DOMContentLoaded', function() {
	const savedTheme = localStorage.getItem('theme');

	if (savedTheme === 'dark') {
		html.classList.add('dark');
	}

	// Set initial button label
	if (button) {
		if (html.classList.contains('dark')) {
			button.textContent = '「阴 dark」';
		}
		else {
			button.textContent = '「阳 light」';
		}
	}

	const nav = document.querySelector('nav');
	if (nav) {
		document.documentElement.style.setProperty('--nav-height', nav.offsetHeight + 'px');
	}
	// Start animation if on index
	if (document.getElementById("text")) {
		animateText("hello, world");
	}
});

function toggleTheme() {
	const itWasDark = html.classList.contains('dark');

	html.classList.toggle('dark');
	
	// Saves new theme to localStorage
	if (itWasDark) {
		localStorage.setItem('theme', 'light');
	}
	else {
		localStorage.setItem('theme', 'dark');
	}

	// Updates button text label
	if (button) {
		if (itWasDark) {
			button.textContent = '「阳 light」';
		}
		else {
			button.textContent = '「阴 dark」';
		}
	}
}

function isValidEmail(email) {
    const emailRegex = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
    return emailRegex.test(email);
}

function submitForm() {
    const nameField = document.getElementById('name');
    const emailField = document.getElementById('email');
    const messageField = document.getElementById('message');

    const name = nameField.value.trim();
    const email = emailField.value.trim();
    const message = messageField.value.trim();

    if (!name || !email || !message) {
        alert("Please fill all fields: Name, Email, and Message.");
        return;
    }

    if (!isValidEmail(email)) {
        alert("Please enter a valid email address (e.g., example@gmail.com)");
        return;
    }

    const recipient = 'mail@tristanlee.net';
    const subject = encodeURIComponent(`Contact from Website - ${name} (${email})`);
    const body = encodeURIComponent(
        `Name: ${name}\n` +
        `Email: ${email}\n` +
        `${message}`
    );
    const mailtoLink = `mailto:${recipient}?subject=${subject}&body=${body}`;
    window.location.href = mailtoLink;
    alert("Preparing your message. Your email client will now open. Thanks, " + name + "!");
    nameField.value = '';
    emailField.value = '';
    messageField.value = '';
}

const TYPE_MS = 150;
const PAUSE_MS = 4000;
const typing = { text: "", length: 0, step: 1 };

function animateText(text) {
	typing.text = text;
	typingLoop();
}

function typingLoop() {
	setTimeout(typingLoop, typingTick());
}

function typingTick() {
	typing.length += typing.step;
	document.getElementById("text").textContent = typing.text.slice(0, typing.length);

	if (typing.length > 0 && typing.length < typing.text.length)
		return TYPE_MS;

	typing.step = -typing.step;
	return PAUSE_MS;
}
