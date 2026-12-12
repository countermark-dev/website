// The two videos on /videos and the home page. The files in public/videos
// and the transcripts here come from internal/media/videos (render.mjs):
// the transcript is the voiceover, word for word, one paragraph a scene.
import launchText from './videos/launch.txt?raw';
import demoText from './videos/demo.txt?raw';

export interface Video {
  id: string;
  title: string;
  about: string;
  length: string;
  seconds: number;
  transcript: string[];
  more?: { href: string; label: string }[];
}

const paras = (s: string) => s.trim().split(/\n\s*\n/).map((p) => p.trim());

export const videos: Video[] = [
  {
    id: 'demo',
    title: 'A walkthrough, start to finish',
    about: 'Install, the built-in demo, the report, a countermark.yaml, and the GitHub Action on a pull request. On a clean Linux machine, each part in one continuous take. The wait for the download is sped up, and says so.',
    length: '2 min 30 s',
    seconds: 150,
    transcript: paras(demoText),
  },
  {
    id: 'launch',
    title: 'What Countermark does',
    about: 'The problem, the four steps, and a real report from a live run against our own test agent on Microsoft Foundry.',
    length: '1 min 24 s',
    seconds: 84,
    transcript: paras(launchText),
    more: [
      { href: '/videos/launch-square.mp4', label: 'Square version (1:1)' },
      { href: '/videos/launch-vertical.mp4', label: 'Vertical version (9:16)' },
    ],
  },
];
