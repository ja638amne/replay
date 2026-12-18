import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, Clock, BookOpen } from 'lucide-react';
import { GUIDES, findGuide } from '../lib/guides';
import { GuideCard } from '../components/explore/ExploreCards';
import { PageHeader, EmptyState } from '../components/ui/Dashboard';
import { FloatingCrates } from '../components/illustrations/CrateArt';
import useParallax from '../lib/useParallax';

export function GuidesIndex() {
  return (
    <div className="container-page py-8">
      <PageHeader eyebrow="Collector guides" title="Learn, buy and sell with confidence" subtitle="Practical tips from the Re:Play community" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{GUIDES.map(g => <GuideCard key={g.slug} guide={g} />)}</div>
    </div>
  );
}

export function GuideArticle() {
  const { slug } = useParams();
  const px = useParallax(); // before the early return below (hooks must always run)
  const guide = findGuide(slug);
  if (!guide) return <div className="container-page py-20"><EmptyState icon={BookOpen} title="Guide not found" action={<Link to="/guides" className="btn-primary no-underline">All guides</Link>} /></div>;
  const more = GUIDES.filter(g => g.slug !== slug).slice(0, 3);

  return (
    <article>
      <header ref={px.ref} onMouseMove={px.onMouseMove} onMouseLeave={px.onMouseLeave} className="hero-band">
        <FloatingCrates />
        <div className="container-page pt-8 pb-12 max-w-3xl">
          <Link to="/guides" className="hero-crumb inline-flex items-center gap-1 text-sm no-underline hover:underline mb-4"><ChevronLeft size={16} /> All guides</Link>
          <div><p className="section-label">{guide.category}</p></div>
          <h1 className="hero-band-title">{guide.title}</h1>
          <p className="hero-band-sub" style={{ marginTop: '.8rem', fontSize: '1.05rem' }}>{guide.summary}</p>
          <p className="text-xs mt-3 mb-0 inline-flex items-center gap-1" style={{ color: 'rgba(255,255,255,.8)' }}><Clock size={12} /> {guide.minutes} min read</p>
        </div>
      </header>
      <div className="container-page py-10 max-w-3xl">
        <ol className="list-none p-0 m-0 space-y-6">
          {guide.sections.map(([h, body], i) => (
            <li key={h} className="flex gap-4">
              <span className="w-8 h-8 flex-shrink-0 flex items-center justify-center text-sm font-bold" style={{ background: 'var(--cobalt)', color: '#fff', borderRadius: 999, boxShadow: '0 3px 0 var(--cobalt-dk)' }}>{i + 1}</span>
              <div><h2 className="text-lg font-semibold mb-1">{h}</h2><p className="m-0" style={{ color: 'var(--brown-mid)' }}>{body}</p></div>
            </li>
          ))}
        </ol>
        <div className="mt-10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={{ background: 'var(--butter-soft)', borderRadius: 'var(--radius-lg)' }}>
          <span className="font-semibold">Ready to find your next piece?</span>
          <div className="flex gap-2"><Link to="/explore" className="btn-primary no-underline">Explore</Link><Link to="/wanted" className="btn-outline no-underline">Wanted board</Link></div>
        </div>
      </div>
      <div className="container-page pb-12">
        <h2 className="text-lg font-bold mb-3">More guides</h2>
        <div className="grid gap-3 sm:grid-cols-3">{more.map(g => <GuideCard key={g.slug} guide={g} />)}</div>
      </div>
    </article>
  );
}
