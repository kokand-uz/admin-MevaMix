import gsap from 'gsap';
export const intro = () => gsap.from('#stats .st, #list', { y: 40, opacity: 0, stagger: .08, duration: .7, ease: 'power3.out' });
export const rows = () => gsap.from('.row', { x: -20, opacity: 0, stagger: .04, duration: .4 });
