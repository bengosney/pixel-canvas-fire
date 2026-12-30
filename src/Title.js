import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./Title.css";

const DEFAULT_TITLE = "Pixel Fire";

function titleFromUrl() {
  const title = new URLSearchParams(window.location.search).get("title");
  return title === null ? DEFAULT_TITLE : title;
}

// Kept in the URL so a title can be bookmarked or shared
function saveToUrl(title) {
  const url = new URL(window.location.href);
  if (title === DEFAULT_TITLE) {
    url.searchParams.delete("title");
  } else {
    url.searchParams.set("title", title);
  }
  window.history.replaceState(null, "", url.toString());
}

export default function Title() {
  const [title, setTitle] = useState(titleFromUrl);
  const heading = useRef(null);
  const text = useRef(null);

  // Size the title to fill the width, without getting too tall
  useLayoutEffect(() => {
    const fit = () => {
      if (!heading.current) {
        return;
      }
      heading.current.style.fontSize = "100px";
      const widthPerPixel = text.current.offsetWidth / 100 || 1;
      const size = Math.min((window.innerWidth * 0.9) / widthPerPixel, window.innerHeight * 0.3);
      heading.current.style.fontSize = `${size}px`;
    };

    fit();
    window.addEventListener("resize", fit);
    if (document.fonts) {
      Promise.all([document.fonts.load("1em AmazDooMLeft"), document.fonts.load("1em AmazDooMRight")]).then(fit, fit);
    }
    return () => window.removeEventListener("resize", fit);
  }, [title]);

  useEffect(() => {
    document.title = title || DEFAULT_TITLE;
  }, [title]);

  // The font comes as mirrored halves, so the title tapers to the middle
  const letters = Array.from(title);
  const middle = Math.ceil(letters.length / 2);

  return (
    <h1 className="title" ref={heading}>
      <input
        aria-label="Title"
        value={title}
        maxLength={40}
        spellCheck={false}
        autoComplete="off"
        onChange={event => setTitle(event.target.value)}
        onBlur={() => saveToUrl(title)}
        onKeyDown={event => event.key === "Enter" && event.target.blur()}
      />
      <span className="title-text" ref={text} aria-hidden="true">
        <span>{letters.slice(0, middle).join("")}</span>
        <span>{letters.slice(middle).join("")}</span>
      </span>
    </h1>
  );
}
