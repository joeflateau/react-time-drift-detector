const generateUUID = (): string => {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// Session ID: Should survive bfcache since it's a module-level constant
// The module shouldn't be re-executed when restored from bfcache
const sessionId = generateUUID();

console.log("pageIdentity module loaded - sessionId:", sessionId);

// Page Instance ID: Represents the current "visibility instance"
// Changes when page is shown from bfcache (back/forward navigation)
// Does NOT change when tab is backgrounded/foregrounded
let pageInstanceId = generateUUID();

console.log(
  "pageIdentity module loaded - initial pageInstanceId:",
  pageInstanceId
);

// Track visibility instance changes via pageshow event
// pageshow fires when page is shown, including from bfcache
// persisted=true means it came from bfcache (back/forward)
window.addEventListener("pageshow", (event) => {
  console.log(
    "pageshow event - persisted:",
    event.persisted,
    "sessionId:",
    sessionId
  );
  if (event.persisted) {
    // Page was restored from bfcache - generate new visibility instance ID
    const oldPageInstanceId = pageInstanceId;
    pageInstanceId = generateUUID();
    console.log(
      "Page restored from bfcache - sessionId (should be same):",
      sessionId,
      "- pageInstanceId changed from",
      oldPageInstanceId,
      "to",
      pageInstanceId
    );
  }
});

export const getPageIdentity = () => {
  return {
    sessionId, // Should be constant for this document (survives bfcache)
    pageInstanceId, // Changes when restored from bfcache (back/forward)
  };
};
