import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, Github, Linkedin, Menu, Moon, Sun, X } from 'lucide-react';

const sections = [['/', 'Home'], ['/jobs', 'Jobs'], ['/internships', 'Internships'], ['/resume-builder', 'Resume Builder'], ['/prepare', 'Prepare'], ['/blogs', 'Blog'], ['/employers', 'For employers']];
const preference = 'careerconnect-theme';

function getTheme() {
  const saved = localStorage.getItem(preference);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function Brand() {
  return <Link className="cc-brand" to="/" aria-label="CareerConnect home">
    <span className="cc-logo"><img src="/logo.webp" alt="" /></span>
    <span>Career<span>Connect</span></span>
  </Link>;
}

export function CareerHeader({ accountPath = '/admin', accountLabel = 'Admin' }) {
  const [theme, setTheme] = useState(getTheme);
  const [menuPath, setMenuPath] = useState(null);
  const location = useLocation();
  const open = menuPath === location.key;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const nav = React.useRef(null);
  React.useLayoutEffect(() => {
    const menu = nav.current;
    function align() {
      const active = menu.querySelector('a.active');
      menu.style.setProperty('--slide', (active?.offsetLeft || 0) + 'px');
      menu.style.setProperty('--width', (active?.offsetWidth || 0) + 'px');
    }
    const observer = new ResizeObserver(align);
    observer.observe(menu);
    align();
    return () => observer.disconnect();
  }, [location.pathname, open]);

  function toggleTheme(event) {
    const next = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(preference, next);
    const apply = () => {
      document.documentElement.dataset.theme = next;
      setTheme(next);
    };
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply();
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    document.documentElement.style.setProperty('--theme-center', (box.left + box.width/2) + 'px ' + (box.top + box.height/2) + 'px');
    document.startViewTransition(apply);
  }

  return <header className="cc-header" onKeyDown={event => {
    if (event.key === 'Escape' && open) {
      setMenuPath(null);
      event.currentTarget.querySelector('.cc-menu-toggle')?.focus();
    }
  }}>
    <div className="shell cc-header-inner">
      <Brand />
      <nav ref={nav} className={'cc-nav' + (open ? ' is-open' : '')} id="cc-navigation" aria-label="Main navigation">
        <span aria-hidden="true" className="nav-slide"/>
        {sections.map(([path, label]) => <NavLink key={path} to={path} onClick={() => setMenuPath(null)} end={path === '/'}>{label}</NavLink>)}
        <NavLink className="cc-mobile-account" to={accountPath}>{accountLabel}</NavLink>
      </nav>
      <div className="cc-header-actions">
        <button type="button" className="icon-button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <Link className="button primary cc-account-link" to={accountPath}>{accountLabel} <ArrowUpRight size={16} /></Link>
        <button type="button" className="icon-button cc-menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="cc-navigation" onClick={() => setMenuPath(open ? null : location.key)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </div>
  </header>;
}

export function CareerFooter() {
  return <footer className="cc-footer">
    <div className="shell">
      <div className="cc-footer-grid">
        <div><Brand /><p>Find jobs and internships, and get practical advice for your next step.</p></div>
        <nav aria-label="Explore CareerConnect">
          <h2>Explore</h2>
          {sections.slice(1).map(([path, label]) => <Link key={path} to={path}>{label}</Link>)}
        </nav>
        <div><h2>Developer</h2><p>Designed and built by <strong>Rahul Kumar</strong></p>
          <div className="cc-social">
            <a href="https://github.com/iamrhl18" target="_blank" rel="noreferrer"><Github size={17} /> GitHub</a>
            <a href="https://www.linkedin.com/in/iamrhl18/" target="_blank" rel="noreferrer"><Linkedin size={17} /> LinkedIn</a>
          </div>
        </div>
      </div>
      <div className="cc-footer-bottom"><span>© {new Date().getFullYear()} CareerConnect</span><Link to="/admin">Admin <ArrowUpRight size={14} /></Link></div>
    </div>
  </footer>;
}

export function useCareerReveals() {
  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const elements = document.querySelectorAll('.cc-home > .section, .cc-home > .pathways');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) {
          target.classList.add('cc-enter');
          observer.unobserve(target);
        }
      });
    }, { threshold: 0.12 });
    elements.forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, []);
}
