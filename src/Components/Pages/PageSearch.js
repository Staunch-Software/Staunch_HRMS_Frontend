import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FileText, Search, X } from "lucide-react";
import styles from "./TopSection.module.css";
import { useClickOutside } from "../../ui/utils";
import { searchPages } from "./navConfig";
import { filterItems, useSite } from "../../services/siteService";

/** Top-bar page search: type to filter pages, arrows + Enter to go, "/" focuses it. */
const PageSearch = ({ recruiter = false }) => {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const ref = useRef(null);
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const results = filterItems(searchPages(query, Infinity, recruiter), useSite()).slice(0, 10);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, open, close);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (((e.key === "/" && !e.ctrlKey && !e.metaKey) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) && !["INPUT", "TEXTAREA", "SELECT"].includes(tag) && !document.activeElement?.isContentEditable) {
        e.preventDefault();
        setOpen(true);
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);
  useEffect(() => {
    if (open) document.getElementById("page-result-" + highlight)?.scrollIntoView?.({block: "nearest"});
  }, [highlight, open]);
  const go = (page) => {
    if (!page) return;
    const company = pathname.startsWith("/app/recruitment/") && new URLSearchParams(search).get("company");
    navigate(company && page.path.startsWith("/app/recruitment/")
      ? { pathname: page.path, search: "?" + new URLSearchParams({ company }) }
      : page.path);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.max(0, Math.min(h + 1, results.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[highlight]);
    } else if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const listId = "page-search-results";
  const showList = open && query.trim();

  return (
    <div className={styles.searchWrap} ref={ref} onBlur={e=>{
      if (!e.currentTarget.contains(e.relatedTarget)) close();
    }}>
      <button className={styles.searchOpen} type="button" onClick={()=>setOpen(true)} aria-label="Search pages"><Search size={19}/></button>
      <div className={styles.searchBar+" "+(open?styles.searching:"")}>
        <Search className={styles.searchIcon} aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          className={styles.searchInput}
          placeholder="Search pages"
          aria-label="Search pages"
          role="combobox"
          aria-expanded={Boolean(showList)}
          aria-controls={showList ? listId : undefined}
          aria-activedescendant={showList && results[highlight] ? "page-result-"+highlight : undefined}
          aria-autocomplete="list"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlight(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        {!query && <kbd className={styles.kbd}>/</kbd>}
        {open && <button type="button" className={styles.searchClose} aria-label="Close search" onClick={()=>{setQuery("");close();}}><X size={17}/></button>}
      </div>
      {showList && (
        <ul className={styles.searchResults} id={listId} role="listbox">
          {results.length === 0 && <li className={styles.searchEmpty}>No matching pages</li>}
          {results.map((page, i) => {
            const Icon = page.icon || FileText;
            return (
              <li key={page.path} id={"page-result-"+i} onMouseDown={e=>e.preventDefault()} role="option" aria-selected={i === highlight}>
                <button
                  type="button"
                  tabIndex={-1}
                  className={`${styles.searchResult} ${i === highlight ? styles.searchResultActive : ""}`}
                  onMouseEnter={() => setHighlight(i)}
                  onClick={() => go(page)}
                >
                  <Icon className={styles.searchResultIcon} aria-hidden="true" />
                  <span className={styles.searchLabel}>{page.label}</span>
                  {page.group && <span className={styles.searchGroup}>{page.group}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default PageSearch;
