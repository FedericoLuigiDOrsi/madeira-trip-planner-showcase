import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

const SLIDES = [
  {
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC85ANSrIKEdxtOZNGkDFFChdNeAvJiBWiSaurN4QHGWrhD6UHPnqzed2Jx1fCpYrEqvp3cBR7Ha1OooeWhVFETgk8Eguk8BPvUJHRPmGWsnotuestAqpSOMNiEKZpYbbJkZA-qhmqUhqdPnciZoOhIoM1B_Sl8r7tbn7_21tAnYw3jI6rN80AhXLxOBTsWnbIjJSe4jEaSWz8MNZtvvDmGfpnMVW5xD0uQRnVWQQGIHtXof7Z_sjyQhRIFdQEUvKQ45tsVS8Oqmg',
    title: 'Decidete il viaggio insieme',
    body: "Ognuno swipa sul proprio telefono. L'app raccoglie i gusti di tutti e li incrocia in un unico piano per Madeira.",
    cover: false,
  },
  {
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB3_uD72u5jpTfSl99Px3Lm84gx2NHGub_TUCG09ZaRo1juW74ivRipknCh-SGpVolzWiPXoEUerIRM9K52952yUZmnzP-s01uO8pUQIyhTKcHZcYskKQZZqQ3sG3aXxDUkn-aVVG0XzhrcBZuj_xxEb6OXtubBojGsFx4GvcNpDXGVWxUoIyOG-V67UVsDgnTxQqIK-2eWSNrjTYuWBuPzPVz0FWYFG7Z_PPMHQVKnqinNLTDDAvrn13JWPx-uuQF-o8SHmSQKFQ',
    title: 'Un gesto, una scelta',
    body: 'Trascina a destra se ti piace, a sinistra per saltare, in alto per un must-do. Tocca ℹ️ per i dettagli, o usa i tasti sotto la card.',
    cover: false,
  },
  {
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCa7vDbHEgBCbrmJ9sN2glD1Z_EJW6Uf96Ju5ZnrZcKmn4rU1h6NLKkSN8EW_Fo2DAX14Oo3fS7TsE4HojUUXMnkTMX4xRCipSTYALgWRsMEZxYqQQTwpl8lfjD_4VPOnxJNzUPJvfWedj7acAghrbNof6HDH9yu5VpqwXzQGbrQBBbZsbTobJtE_DiXACZcomYKy564H1a-Fb22nV4B3oM2SFypuJzgQYs2fWR3_IyT-G4_lyj1cOtQjq_e-EYEPIOcAD4Z3xp20B3',
    title: 'Le preferenze si incrociano',
    body: "Prima i vibe, poi i luoghi filtrati su misura. L'app garantisce a ognuno i suoi preferiti, mette dentro i must-do e scarta ciò che ha un veto.",
    cover: false,
  },
  {
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCxrpoFTlv0egGK1e5ahbSefMLb_sMFQzpaEWeKOlt0KuqPSCtC-Xk3H44mq9oZqhwUlU5IJ89QlbDHF5lm0ebUvqflNXb_I4h50uhUvlR75c_P8R44YpR08VTwkL9QDWbr4wwxdH_QY51-1TfPH6uFB773VHpMUaKdl5T8w9v0VayMAKZ2cDZZw8ggDeYNfetkwfxk9Jr4-6765nYq-P9-D2fjiATbO4g7udnNppd5J1iteevhHSGhfiv-4Hq4lVxEZCeKzkoTnA',
    title: 'Pronti a partire?',
    body: 'Scegli il tuo nome, completa il profilo in 30 secondi e inizia a swipare.',
    cover: true,
  },
];

const DONE_KEY = 'mtp_onboarding_done';

export default function Onboarding() {
  const navigate = useNavigate();
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(1);

  function done() {
    localStorage.setItem(DONE_KEY, '1');
    navigate('/', { replace: true });
  }

  function next() {
    if (idx < SLIDES.length - 1) {
      setDir(1);
      setIdx((i) => i + 1);
    } else {
      done();
    }
  }

  const slide = SLIDES[idx];
  const isLast = idx === SLIDES.length - 1;

  return (
    <div className="max-w-[430px] mx-auto min-h-dvh flex flex-col bg-bg overflow-hidden">
      {/* Header */}
      <header className="flex justify-end items-center px-screen-edge py-4 shrink-0 h-14">
        {!isLast && (
          <button onClick={done} className="text-[13px] font-semibold text-ink-3 hover:opacity-70 transition-opacity">
            Salta
          </button>
        )}
      </header>

      {/* Hero card with AnimatePresence */}
      <div className="flex-1 flex flex-col px-screen-edge items-center">
        <div className="w-full bg-surface rounded-3xl shadow-card overflow-hidden aspect-[4/5] mb-10 relative">
          <AnimatePresence initial={false} custom={dir} mode="wait">
            <motion.div
              key={idx}
              custom={dir}
              initial={{ opacity: 0, x: dir * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -40 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              <img
                src={slide.img}
                alt={slide.title}
                className={`w-full h-full ${slide.cover ? 'object-cover' : 'object-contain p-8'}`}
              />
              {slide.cover && (
                <>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute bottom-6 left-6 inline-flex items-center gap-1.5 bg-white/95 rounded-full px-3 py-1.5 text-[12px] font-semibold text-ink shadow-soft">
                    🌋 Madeira
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Text */}
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="text-center max-w-[300px]"
          >
            <h1 className="font-display font-bold text-[27px] leading-[1.2] text-ink mb-3">{slide.title}</h1>
            <p className="text-[15px] text-ink-2 leading-relaxed">{slide.body}</p>
          </motion.div>
        </AnimatePresence>

        {/* Progress dots */}
        <div className="flex items-center gap-2 mt-10">
          {SLIDES.map((_, i) => (
            <div
              key={i}
              className="h-2 rounded-full transition-all duration-300"
              style={{
                width: i === idx ? 24 : 8,
                backgroundColor: i === idx ? '#212529' : '#d6d8db',
              }}
            />
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="px-screen-edge pb-12 pt-6 shrink-0">
        <button
          onClick={next}
          className="w-full h-14 bg-dark text-white rounded-full flex items-center justify-center gap-2 font-semibold text-[15px] active:opacity-90 active:scale-[0.98] transition-all"
        >
          <span>{isLast ? 'Inizia' : 'Avanti'}</span>
          <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
        </button>
        {isLast && (
          <button
            onClick={done}
            className="w-full mt-4 py-2 text-center text-[14px] font-semibold text-ink hover:opacity-70 transition-opacity"
          >
            Ho già un codice viaggio
          </button>
        )}
      </div>
    </div>
  );
}
