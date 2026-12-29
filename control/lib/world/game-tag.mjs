// One inert receipt for a playable page. Only the owning game reads player state.
export const receiptStart = '<script type="application/json" id="mojulo-game-revision">'
export const receiptHTML = receipt => receiptStart + JSON.stringify(receipt).replaceAll('<','\\u003c') + '</script>'
