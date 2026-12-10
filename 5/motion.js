// Motion enhances visible content; nothing depends on animation to be readable.
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionEase = 'cubic-bezier(.22, 1, .36, 1)';
const activeReveals = new Set();
const revealObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  const entering = entries.filter(entry => entry.isIntersecting);
  entering.forEach((entry, index) => {
    revealObserver.unobserve(entry.target);
    if (motionPreference.matches || !entry.target.animate) return;
    const animation = entry.target.animate([
      { opacity: 0, transform: 'translateY(20px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 760, delay: Math.min(index * 75, 225), easing: motionEase, fill: 'backwards' });
    activeReveals.add(animation);
    animation.finished.catch(() => {}).finally(() => activeReveals.delete(animation));
  });
}, { threshold: .08 }) : null;

function revealStories() {
  if (!revealObserver) return;
  revealObserver.disconnect();
  activeReveals.forEach(animation => animation.cancel());
  document.querySelectorAll('.featured, .section-heading, .story-card, .empty').forEach(element => revealObserver.observe(element));
}

function animateBookmark(id) {
  if (motionPreference.matches) return;
  document.querySelectorAll(`[data-save="${id}"] svg`).forEach(element => {
    element.animate?.([
      { transform: 'scale(1)' },
      { transform: 'translateY(-3px) scale(1.2)', offset: .45 },
      { transform: 'scale(1)' }
    ], { duration: 420, easing: motionEase });
  });
}

motionPreference.addEventListener('change', event => {
  if (event.matches) activeReveals.forEach(animation => animation.cancel());
});
