// The two search pages, by path: used by the header, the proxy and the guide menu. Pure.
export const searchHref = (mode: string): string => (mode === "developer" ? "/developer/search/" : "/search/");
export const isSearchPath = (pathname: string): boolean => /^\/(developer\/)?search\/?$/.test(pathname);
