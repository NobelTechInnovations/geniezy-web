// Pages anyone must be able to read or use without choosing a delivery location first: the
// policies, help, signing in (also back from Google), gift cards (also back from PayU) and
// Share & earn. Everywhere else the location decides which products and delivery times show.
const NO_GATE = [/^\/policies(\/|$)/, /^\/help(\/|$)/, /^\/login$/, /^\/auth\//, /^\/gift-card(\/|$)/, /^\/share-and-earn(\/|$)/];

export const worksWithoutLocation = (pathname) => NO_GATE.some((re) => re.test(pathname));
