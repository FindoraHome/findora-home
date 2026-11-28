onRecordEnrich((e) => {
    if (e.requestInfo.hasSuperuserAuth()) return e.next();

    const detail = e.app.findRecordsByFilter("product_source_details", "product = {:id}", "", 1, 0, { id: e.record.id })[0];
    const source = (detail?.getString("normal_link") || "").trim();
    const url = /^https:\/\/([a-z0-9.-]+)(\/[^?#\s\\]*)?(?:\?([^#\s\\]*))?(?:#[^\s\\]*)?$/i.exec(source);
    let link = "";
    if (url) {
        const host = url[1].toLowerCase().replace(/^www\./, "");
        const path = url[2] || "/";
        const redirect = /^(?:amzn\.(?:to|eu)|link\.amazon|amzlinks\.in|onelink\.shein\.com)$/.test(host)
            || (host === "digistore24.com" && /^\/(?:redir|redirection)\//i.test(path));
        if (!redirect) {
            const amazon = /^amazon\.(?:de|com|co\.uk|fr|it|es|nl|se|pl|ca|com\.au)$/.test(host);
            const asin = amazon && /\/(?:dp|gp\/(?:product|aw\/d))\/([a-z0-9]{10})(?:\/|$)/i.exec(path);
            if (asin) {
                link = "https://" + url[1] + "/dp/" + asin[1].toUpperCase();
            } else {
                const tracking = /^(?:aff(?:iliate)?(?:_?id)?|aff_sub\d*|ascsubtag|camp(?:aignkey)?|gclid|fbclid|ismg_ol|linkcode|linkid|ref_?|tag|utm_[a-z0-9_]+)$/i;
                const parameters = (url[3] || "").split("&").filter(part => {
                    if (!part) return false;
                    try {
                        return !tracking.test(decodeURIComponent(part.split("=")[0]));
                    } catch (_) {
                        return false;
                    }
                });
                link = "https://" + url[1] + path + (parameters.length ? "?" + parameters.join("&") : "");
            }
        }
    }
    e.record.set("link", link);
    return e.next();
}, "products");
