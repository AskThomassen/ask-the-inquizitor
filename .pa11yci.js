// Accessibility checks: `npm run a11y` (against a running server).
// BASE_URL defaults to http://localhost:3000. Set PA11Y_CHROME to use a
// locally installed Chrome instead of the one Puppeteer downloads.
const base = process.env.BASE_URL || "http://localhost:3000";
const themes = ["pub", "chalk", "garden"];

const start = ["click element .btn-primary", "wait for element input[name=answer] to be visible"];
const answer = (guess) => [
  ...start,
  `set field input[name=answer] to ${guess}`,
  "click element button[type=submit]",
  "wait for element .reveal to be visible",
];

const pages = [
  { path: "/", name: "home" },
  { path: "/geography", name: "section" },
  { path: "/cocktails", name: "setup" },
  { path: "/cocktails", name: "question", actions: start },
  { path: "/geography/europe", name: "wrong answer", actions: answer("Atlantis") },
  { path: "/image-quizes/flags", name: "picture, passed", actions: [...start, "click element .btn-quiet", "wait for element .reveal to be visible"] },
  {
    path: "/movies",
    name: "final score",
    actions: [
      ...start,
      ...Array.from({ length: 10 }, () => [
        "click element .btn-quiet",
        "wait for element .reveal to be visible",
        "click element button[type=submit]",
      ]).flat(),
      "wait for element .score-ring to be visible",
    ],
  },
];

module.exports = {
  defaults: {
    standard: "WCAG2AA",
    runners: ["axe", "htmlcs"],
    timeout: 60000,
    // Let the reveal animation and web fonts settle before measuring contrast.
    wait: 1500,
    chromeLaunchConfig: {
      executablePath: process.env.PA11Y_CHROME || undefined,
      args: ["--no-sandbox"],
    },
  },
  urls: themes.flatMap((theme) =>
    pages.map(({ path, actions = [] }) => ({
      url: `${base}${path}?theme=${theme}`,
      actions,
    }))
  ),
};
