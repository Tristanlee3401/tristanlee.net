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
