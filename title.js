const label = SITES[location.host]?.label;

if (label) {
  const prefix = label + " ";

  const apply = () => {
    if (!document.title.startsWith(prefix)) {
      document.title = prefix + document.title;
    }
  };

  const watch = () => {
    const t = document.querySelector("title");
    if (!t) return false;
    new MutationObserver(apply).observe(t, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    apply();
    return true;
  };

  if (!watch()) {
    const o = new MutationObserver(() => {
      if (watch()) o.disconnect();
    });
    o.observe(document, { childList: true, subtree: true });
  }
}
