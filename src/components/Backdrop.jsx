import { motion, useScroll, useSpring } from 'framer-motion'

/* Barra fina de progreso de lectura, arriba del todo */
export function ScrollBar() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 })
  return <motion.div className="scrollbar" style={{ scaleX }} aria-hidden="true" />
}
