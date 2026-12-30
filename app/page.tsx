import { createHash } from 'node:crypto';
import Audit from './_home/Audit';
import { LOG } from './_home/log';
import Proof from './_home/Proof';
import Rulebooks from './_home/Rulebooks';
import SmoothScroll from './_home/SmoothScroll';
import Steps from './_home/Steps';
import s from './_home/home.module.css';

export default function Home() {
  return (
    <div className={s.desk}>
      <SmoothScroll />
      <header className={s.top}>
        <a href="#top" className={s.logo}>StarkAI</a>
        <nav aria-label="Main">
          <a href="#record">Record</a>
          <a href="#rules">Rulebooks</a>
          <a href="#how">How it works</a>
          <a href="#tests">Tests</a>
        </nav>
      </header>
      <main>
        <Audit />
        <Rulebooks />
        <Steps hash={createHash('sha256').update(LOG).digest('hex')} />
        <Proof />
      </main>
      <footer className={s.end} data-frame>
        <h2>Check it before you send it.</h2>
        <a className={s.primary} href="#top">Run an audit</a>
        <p>Not legal advice. The people in the samples are made up and the numbers are published test numbers. <a href="https://github.com/shivanshubyte/starkai" target="_blank" rel="noreferrer">See the code on GitHub</a></p>
      </footer>
    </div>
  );
}
