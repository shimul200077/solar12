import React from 'react'
import styles from './Home.module.css'

const Home = () => {
   
    return (
        <div className={styles.pageContainer}>
            
            <section className={styles.hero}>
            <h1>Switch to Solar, Shine Everyday ☀️</h1>
<div className={styles.paragraph}>
  <p>From rooftop panels to smart energy solutions – we make solar simple, 
     cost-effective, and future-ready for your home or business.</p>
</div>

<div className={styles.imgContainer}>
  <img 
    src="/icons/adroit-front.png" 
    alt="invoicing-app" 
    style={{ width: "720px", height: "auto", display: "inline-block",marginTop: "50px" }}
  />
</div>

            </section>
        </div>
    )
}

export default Home
