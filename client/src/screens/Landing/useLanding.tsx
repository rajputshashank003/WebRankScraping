import { useEffect, useState } from "react";

const SCROLLED_OFFSET_PX = 24;

const useLanding = () => {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    // Header turns solid once the page scrolls past the hero top
    useEffect(() => {
        const onScroll = () => setIsScrolled(window.scrollY > SCROLLED_OFFSET_PX);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    const toggleMenu = () => setIsMenuOpen((open) => !open);
    const closeMenu = () => setIsMenuOpen(false);

    return {
        isScrolled,
        isMenuOpen,
        toggleMenu,
        closeMenu,
    };
};

export default useLanding;
