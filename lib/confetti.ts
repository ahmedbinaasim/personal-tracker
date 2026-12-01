/** Lazy-loaded so the confetti library never weighs on first paint. */
export async function celebrate(scale: "day" | "month" = "day") {
  const { default: confetti } = await import("canvas-confetti");
  const big = scale === "month";
  confetti({
    particleCount: big ? 140 : 60,
    spread: big ? 90 : 60,
    startVelocity: big ? 45 : 32,
    origin: { y: 0.7 },
    colors: ["#c9a961", "#e8d7a3", "#4fb588", "#e8eee9"],
    disableForReducedMotion: true,
    scalar: 0.9,
  });
}
