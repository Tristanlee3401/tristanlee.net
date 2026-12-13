const TYPE_MS = 150;
const PAUSE_MS = 4000;

const typing = {
	text: "",
	length: 0,
	step: 1
};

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

animateText("hello, world");
