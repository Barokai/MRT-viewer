/**
 * How to, About and What's new dialogs
 * The first two are plain HTML in index.html, the changelog comes from release-info.js.
 */

class Dialogs {
  static init() {
    const { version, releases } = window.RELEASE_INFO;
    document.querySelectorAll('[data-version]').forEach(el => { el.textContent = `v${version}`; });
    document.getElementById('changelogBody').append(...releases.flatMap(Dialogs.renderRelease));

    document.querySelectorAll('[data-open-dialog]').forEach(button => {
      button.addEventListener('click', () => {
        button.closest('dialog')?.close();
        document.getElementById(button.dataset.openDialog).showModal();
      });
    });

    document.querySelectorAll('dialog').forEach(dialog => {
      dialog.addEventListener('click', (e) => {
        // The content fills the dialog, so a click on the dialog itself is on the backdrop
        if (e.target === dialog || e.target.closest('[data-close-dialog]')) dialog.close();
      });
    });
  }

  static renderRelease(release) {
    const heading = document.createElement('h3');
    heading.textContent = `${release.version} · ${release.date}`;

    const list = document.createElement('ul');
    for (const { topic, text } of release.changes) {
      const item = document.createElement('li');
      if (topic) {
        const strong = document.createElement('strong');
        strong.textContent = topic;
        item.append(strong, ' ');
      }
      item.append(text);
      list.append(item);
    }
    return [heading, list];
  }

  static isOpen() {
    return document.querySelector('dialog[open]') !== null;
  }
}
