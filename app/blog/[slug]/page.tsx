import type { Metadata } from 'next';
import Link from 'next/link';
import { isLive } from '../../../lib/links';
import { notFound } from 'next/navigation';
import { getPosts, getPost, postPath, postEncodedPath, ogKey } from '../../../lib/blog';
import { breadcrumbJsonLd } from '../../../lib/jsonld';
import { Actions, IconArrow, JsonLd, PhotoTop, pickPhoto } from '../../../components/Common';
import { BRAND, SITE_URL, shareMeta } from '../../../lib/site';
import { CASES } from '../../../lib/data';

export const dynamicParams = false;

// 글이 0편이면 정적 export 가 빈 목록을 거부하므로 자리표시 1개 → notFound (sitemap·목록에는 안 나감)
export function generateStaticParams() {
  const posts = getPosts();
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: '_none' }];
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = getPost(params.slug);
  if (!p) return {};
  const url = postEncodedPath(p);
  const share = shareMeta(ogKey(p), `${p.title} - ${BRAND}`, { title: p.title, description: p.description, url });
  return {
    title: process.env.WEBBLOG && `${p.title} | ${BRAND}`.length > 40 ? p.title : `${p.title} | ${BRAND}`, // 서브도메인 블로그는 title 전체 40자
    description: p.description,
    alternates: { canonical: url },
    ...share,
    openGraph: { ...share.openGraph, type: 'article', publishedTime: p.publishedAt },
  };
}

const fmt = (d: string) => d.replace(/-/g, '.');

// 본문 인라인: [글자](/경로) 만 링크로. 내부 경로만 Link, 나머지는 글자만
const Inline = ({ text }: { text: string }) => (
  <>{text.split(/(\[[^\]]+\]\([^)]+\))/g).map((t, i) => {
    const m = t.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (!m) return t;
    return m[2].startsWith('/') && isLive(m[2]) ? <Link key={i} href={m[2]}>{m[1]}</Link> : m[1];
  })}</>
);

export default function BlogPost({ params }: { params: { slug: string } }) {
  const p = getPost(params.slug);
  if (!p) notFound();
  const path = postEncodedPath(p);
  const others = getPosts().filter((x) => x.slug !== p.slug).slice(0, 5);

  return (
    <main>
      <JsonLd data={[
        breadcrumbJsonLd([{ name: '홈', path: '/' }, { name: '블로그', path: '/blog/' }, { name: p.title, path }]),
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: p.title, description: p.description, inLanguage: 'ko',
          datePublished: p.publishedAt, dateModified: p.publishedAt,
          image: `${SITE_URL}/og/${encodeURIComponent(ogKey(p))}.jpg`,
          mainEntityOfPage: `${SITE_URL}${path}`,
          author: { '@id': `${SITE_URL}/#business` },
          publisher: { '@id': `${SITE_URL}/#business` },
          keywords: p.keyword,
        },
      ]} />
      <PhotoTop photo={pickPhoto(p.slug)} className="page-hero">
        <nav className="crumbs" aria-label="경로"><Link href="/">홈</Link><span>/</span><Link href="/blog/">블로그</Link></nav>
        <h1 className="page-title">{p.title}</h1>
        <p className="page-lead">{fmt(p.publishedAt)} · {BRAND}</p>
      </PhotoTop>
      <div className="wrap content">
        <article className="prose post">
          {p.sections.map((s, i) => (
            <section key={s.h} data-reveal>
              <h2>{s.h}</h2>
              {s.blocks.map((b, j) => {
                if (typeof b === 'string') return <p key={j} className={i === 0 && j === 0 ? 'first' : ''}><Inline text={b} /></p>;
                if ('img' in b) { // 업체 시공 사진(public/img/w###.webp) — 크기는 data/cases.json
                  const k = CASES.find((c) => b.img === `/img/${c.id}.webp`);
                  return <figure key={j} className="post-fig"><img src={b.img} alt={b.alt} width={k?.w} height={k?.h} loading="lazy" /></figure>;
                }
                if ('rows' in b) return (
                  <div key={j} className="post-table"><table>
                    <thead><tr>{b.rows[0].map((c, k) => <th key={k}><Inline text={c} /></th>)}</tr></thead>
                    <tbody>{b.rows.slice(1).map((r, k) => <tr key={k}>{r.map((c, m) => <td key={m}><Inline text={c} /></td>)}</tr>)}</tbody>
                  </table></div>
                );
                const Tag = b.ol ? 'ol' : 'ul';
                return <Tag key={j}>{b.items.map((t, k) => <li key={k}><Inline text={t} /></li>)}</Tag>;
              })}
            </section>
          ))}
        </article>
        <section className="sec">
          <h2 className="area-h">문제 부위 사진을 먼저 보내 주세요</h2>
          <p className="prose-p">물이 새는 곳, 언 배관, 보일러·분배기 주변을 찍어 문자로 보내 주시면 통화 때 바로 이어서 설명드립니다.</p>
          <Actions />
        </section>
        {others.length > 0 && (
          <section className="sec">
            <h2 className="area-h">다른 글</h2>
            <ul className="linklist">{others.map((x) => <li key={x.slug}><Link href={postPath(x)}>{x.title}<IconArrow /></Link></li>)}</ul>
          </section>
        )}
        <p><Link href="/blog/" className="more">블로그 전체 글 <IconArrow /></Link></p>
      </div>
    </main>
  );
}
