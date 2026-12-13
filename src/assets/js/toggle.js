const root = document.documentElement;
const button = document.getElementById("themeToggle");

const LABEL = {
	light: "「阳 light」",
	dark: "「阴 dark」"
};

const OTHER = {
	light: "dark",
	dark: "light"
};

function currentTheme() {
	if (localStorage.getItem("theme") === "dark")
		return "dark";
	return "light";
}

function setTheme(theme) {
	root.classList.toggle("dark", theme === "dark");
	localStorage.setItem("theme", theme);
	button.textContent = LABEL[theme];
}

function toggleTheme() {
	setTheme(OTHER[currentTheme()]);
}

setTheme(currentTheme());
root.style.setProperty("--nav-height", document.querySelector("nav").offsetHeight + "px");

if (document.getElementById("text"))
	animateText("hello,world");
