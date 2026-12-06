// Accessible tabs (WAI-ARIA tab pattern) with keyboard support and a URL hash.
//
//   const tabs = mountTabs(tablistElement, {
//     onShow: (id, panel) => {},        // called every time a tab is shown
//   });
//
// Markup: the tablist contains buttons with role="tab", data-tab="<id>" and
// aria-controls="<panel id>"; every panel has role="tabpanel". The hash "#<id>" opens a tab,
// so other pages can link straight to it (for example laboratory.html#karyotype).

export function mountTabs(tablist, { onShow = () => {}, defaultId = null } = {}) {
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const panelOf = (tab) => document.getElementById(tab.getAttribute('aria-controls'));
  const ids = tabs.map((t) => t.dataset.tab);

  function show(id, { focus = false, updateHash = true } = {}) {
    const target = tabs.find((t) => t.dataset.tab === id) || tabs[0];
    for (const tab of tabs) {
      const selected = tab === target;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panelOf(tab).hidden = !selected;
    }
    if (focus) target.focus();
    if (updateHash && location.hash !== `#${target.dataset.tab}`) {
      history.replaceState(null, '', `#${target.dataset.tab}`);
    }
    // keep the selected tab visible in the scrollable list (phones)
    target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    onShow(target.dataset.tab, panelOf(target));
  }

  tablist.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) show(tab.dataset.tab);
  });

  tablist.addEventListener('keydown', (event) => {
    const current = tabs.indexOf(document.activeElement);
    if (current === -1) return;
    let next = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (current + 1) % tabs.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (current - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    show(tabs[next].dataset.tab, { focus: true });
  });

  // Links and the back button change the hash
  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (ids.includes(id)) show(id, { updateHash: false });
  });

  const fromHash = location.hash.slice(1);
  const start = ids.includes(fromHash) ? fromHash : defaultId || ids[0];
  show(start, { updateHash: ids.includes(fromHash) });
  return { show, ids };
}
