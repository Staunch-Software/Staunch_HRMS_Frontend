import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Search } from "lucide-react";
import styles from "./TopSection.module.css";
import { useClickOutside } from "../../ui/utils";
import { searchPages } from "./navConfig";
import { filterItems, useSite } from "../../services/siteService";

/** Top-bar page search: type to filter pages, arrows + Enter to go, "/" focuses it. */
const PageSearch = ({ recruiter = false }) => {
  const navigate = useNavigate();
  const ref = useRef(null);
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const results = filterItems(searchPages(query, 8, recruiter), useSite());
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, open, close);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(tag) && !document.activeElement?.isContentEditable) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const go = (page) => {
    if (!page) return;
    navigate(page.path);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, results.length - 1));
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
    <div className={styles.searchWrap} ref={ref}>
      <div className={styles.searchBar}>
        <Search className={styles.searchIcon} aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          className={styles.searchInput}
          placeholder="Search pages"
          aria-label="Search pages"
          role="combobox"
          aria-expanded={Boolean(showList)}
          aria-controls={listId}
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
      </div>
      {showList && (
        <ul className={styles.searchResults} id={listId} role="listbox">
          {results.length === 0 && <li className={styles.searchEmpty}>No matching pages</li>}
          {results.map((page, i) => {
            const Icon = page.icon || FileText;
            return (
              <li key={page.path} role="option" aria-selected={i === highlight}>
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
