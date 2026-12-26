/** What to tell the buyer: the server's words, or this site's own, never a program's ("timeout of 15000ms exceeded"). */
export const reason = (error, otherwise) => error?.response?.data?.message || (error?.name === 'Error' && error.message) || otherwise;
