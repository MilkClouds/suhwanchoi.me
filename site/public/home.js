const filter = document.querySelector('.filter');
const papers = [...document.querySelectorAll('.paper')];
const byDate = [...papers].sort((a, b) => a.dataset.order - b.dataset.order);
const [selected, all] = filter.querySelectorAll('button');
all.querySelector('span').textContent = papers.length;

function showPapers(showAll) {
  selected.setAttribute('aria-pressed', !showAll);
  all.setAttribute('aria-pressed', showAll);
  document.querySelector('.papers').replaceChildren(...(showAll ? byDate : papers));
  for (const paper of papers) {
    paper.hidden = !showAll && !paper.classList.contains('selected');
  }
}

selected.onclick = () => showPapers(false);
all.onclick = () => showPapers(true);
showPapers(false);
filter.hidden = false;

const dialog = document.querySelector('dialog');
const viewer = dialog.querySelector('div');
for (const link of document.querySelectorAll('.preview')) {
  link.onclick = event => {
    if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const poster = link.querySelector('img');
    const video = link.pathname.endsWith('.mp4');
    const media = document.createElement(video ? 'video' : 'img');
    if (video) {
      media.controls = media.playsInline = media.muted = media.autoplay = true;
      media.poster = poster.dataset.still || poster.src;
      media.setAttribute('aria-label', poster.alt);
    } else {
      media.alt = poster?.alt || link.dataset.caption;
    }
    media.src = link.href;
    dialog.querySelector('strong').textContent = link.dataset.caption || link.getAttribute('aria-label').split(' ').slice(1).join(' ');
    dialog.querySelector('#owa-credit').hidden = !link.closest('.owa');
    viewer.replaceChildren(media);
    dialog.showModal();
  };
}
dialog.onclick = event => {
  if (event.target === dialog) dialog.close();
};
dialog.onclose = () => viewer.replaceChildren();
