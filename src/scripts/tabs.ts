// Tabs: inside [data-look], each role=tab shows the panel its aria-controls names. Without scripts the first shows.
for (const look of document.querySelectorAll<HTMLElement>("[data-look]")) {
  const tabs = [...look.querySelectorAll<HTMLButtonElement>("[role=tab]")];
  const choose = (n: number, focus = false) => {
    tabs.forEach((t, i) => {
      const on = i === n;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")!)!.hidden = !on;
    });
    const names = tabs[n].parentElement!;
    names.scrollTo({ left: tabs[n].offsetLeft - names.offsetLeft - 40, behavior: "smooth" });
    if (focus) tabs[n].focus({ preventScroll: true });
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => choose(i));
    t.addEventListener("keydown", (e) => {
      const to = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
      if (to !== undefined) { e.preventDefault(); choose(to, true); }
    });
  });
}
