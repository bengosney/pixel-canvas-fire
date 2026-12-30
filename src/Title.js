import React, { useLayoutEffect, useRef } from "react";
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

// The font comes as mirrored halves, so the title tapers to the middle
function showTitle(element, title) {
  const letters = Array.from(title);
  const middle = Math.ceil(letters.length / 2);
  element.textContent = letters.slice(0, middle).join("");
  if (letters.length > 1) {
    const right = document.createElement("span");
    right.className = "right";
    right.textContent = letters.slice(middle).join("");
    element.appendChild(right);
  }
  document.title = title || DEFAULT_TITLE;
}

function readTitle(element) {
  return element.textContent.replace(/\s+/g, " ").trim();
}

// Size the title to fill the width, without getting too tall
function fit(element) {
  const wrapper = element.parentNode;
  wrapper.style.fontSize = "100px";
  const widthPerPixel = element.offsetWidth / 100 || 1;
  const size = Math.min((window.innerWidth * 0.9) / widthPerPixel, window.innerHeight * 0.3);
  wrapper.style.fontSize = `${size}px`;
}

// React leaves the contents alone: the browser owns them while you type, and
// the halves are evened out again on leaving. Doing that on every key would
// break typing on phone keyboards.
export default function Title() {
  const text = useRef(null);

  useLayoutEffect(() => {
    const element = text.current;
    let mounted = true;
    const refit = () => mounted && fit(element);

    try {
      element.contentEditable = "plaintext-only";
    } catch (error) {
      element.contentEditable = "true"; // older Firefox
    }
    showTitle(element, titleFromUrl());
    refit();

    window.addEventListener("resize", refit);
    if (document.fonts) {
      Promise.all([document.fonts.load("1em AmazDooMLeft"), document.fonts.load("1em AmazDooMRight")]).then(refit, refit);
    }
    return () => {
      mounted = false;
      window.removeEventListener("resize", refit);
    };
  }, []);

  const finish = () => {
    const title = readTitle(text.current);
    showTitle(text.current, title);
    fit(text.current);
    saveToUrl(title);
  };

  const onKeyDown = event => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.target.blur();
    }
  };

  const onPaste = event => {
    event.preventDefault();
    document.execCommand("insertText", false, event.clipboardData.getData("text/plain").replace(/\s+/g, " "));
  };

  return (
    <div className="title">
      <div
        className="title-text"
        ref={text}
        role="textbox"
        aria-label="Title"
        spellCheck={false}
        onInput={() => fit(text.current)}
        onBlur={finish}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
      />
    </div>
  );
}
