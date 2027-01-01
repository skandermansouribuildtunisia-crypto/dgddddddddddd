import { ExternalLink, Globe } from 'lucide-react';
import { SiteAd } from '../types/ad';
import {
  buildDestinationUrl,
  formatFontStack,
  formatPromotionText,
  getDisplayDomain,
  getOrderedHeadlines,
  sanitizeUrl,
} from '../utils/adUtils';

interface AdCardPreviewProps {
  ad: SiteAd;
  device: 'desktop' | 'mobile';
  showSearchChrome?: boolean;
  matchReason?: string;
}

export default function AdCardPreview({
  ad,
  device,
  showSearchChrome = false,
  matchReason,
}: AdCardPreviewProps) {
  const s = ad.style;
  const domain = getDisplayDomain(ad.finalUrl);
  const paths = [ad.path1.trim(), ad.path2.trim()].filter(Boolean);
  const displayUrl = paths.length > 0 ? `${domain} › ${paths.join(' › ')}` : domain;
  const destinationUrl = buildDestinationUrl(ad);
  const headlines = getOrderedHeadlines(ad.headlines, 3);
  const headlineLine =
    headlines.length > 0
      ? headlines.join(' | ')
      : ad.siteName.trim() || 'Add your first headline to preview';
  const descLine = ad.descriptions
    .map((d) => d.text.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(' ');
  const promoText = s.showPromotion ? formatPromotionText(ad) : '';
  const visibleCallouts = s.showCallouts ? ad.callouts.map((c) => c.trim()).filter(Boolean) : [];
  const visibleSnippetValues =
    s.showSnippet && ad.snippet.enabled
      ? ad.snippet.values.map((v) => v.trim()).filter(Boolean)
      : [];
  const visibleSitelinks = s.showSitelinks
    ? ad.sitelinks.filter((sl) => sl.text.trim().length > 0).slice(0, 4)
    : [];

  const isMobile = device === 'mobile';
  const isSidebar = s.format === 'sidebar';
  const isHorizontal = s.format === 'banner' || s.format === 'strip';

  const cardStyle: React.CSSProperties = {
    fontFamily: formatFontStack(s.fontFamily),
    backgroundColor: s.bgColor,
    borderColor: s.borderColor,
    borderWidth: `${s.borderWidth}px`,
    borderStyle: s.borderWidth > 0 ? 'solid' : 'none',
    borderRadius: `${s.borderRadius}px`,
    padding: `${s.padding}px`,
    boxShadow: s.shadow ? '0 10px 28px rgba(15, 23, 42, 0.1)' : 'none',
    color: s.textColor,
  };

  const sampleQuery = ad.keywords[0]?.text.trim() || ad.siteName.trim() || domain;

  return (
    <div
      className={`w-full mx-auto transition-all duration-200 ${
        isMobile ? 'max-w-[390px]' : isSidebar ? 'max-w-[340px]' : 'max-w-full'
      }`}
    >
      {showSearchChrome && s.format === 'search' && (
        <div className="mb-3 px-4 py-2.5 bg-[#FFFFFF] border border-[#E2E8F0] rounded-full flex items-center gap-3">
          <Globe className="w-4 h-4 text-[#64748B] shrink-0" />
          <span className="text-sm text-[#0F172A] truncate flex-1">{sampleQuery}</span>
          {matchReason && (
            <span className="text-xs text-[#64748B] whitespace-nowrap shrink-0 hidden sm:inline">
              {matchReason}
            </span>
          )}
        </div>
      )}

      <div style={cardStyle} className="w-full overflow-hidden">
        <div
          className={`flex gap-4 ${
            isHorizontal && !isMobile && !isSidebar
              ? 'flex-row items-center justify-between'
              : 'flex-col'
          }`}
        >
          <div className="flex-1 min-w-0">
            {s.showBadge && (
              <div
                className="text-xs font-bold mb-1.5 tracking-normal"
                style={{ color: s.labelColor }}
              >
                {s.badgeText.trim() || 'Sponsored'}
              </div>
            )}

            <div className="flex items-center gap-2.5 mb-2 min-w-0">
              {s.showFavicon && (
                <span
                  className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[11px] font-bold shrink-0"
                  style={{
                    backgroundColor: ad.faviconBg,
                    color: ad.faviconColor,
                  }}
                >
                  {(ad.faviconText.trim() || domain.slice(0, 1) || 'S').slice(0, 2).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                {ad.siteName.trim() && (
                  <div
                    className="text-sm font-medium leading-tight truncate"
                    style={{ color: s.urlColor }}
                  >
                    {ad.siteName}
                  </div>
                )}
                <div
                  className="text-xs leading-tight truncate opacity-85"
                  style={{ color: s.urlColor }}
                >
                  {displayUrl}
                </div>
              </div>
            </div>

            {destinationUrl ? (
              <a
                href={destinationUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className={`inline-block font-semibold hover:underline leading-snug break-words ${
                  s.format === 'strip'
                    ? 'text-base'
                    : isMobile || isSidebar
                      ? 'text-lg'
                      : 'text-xl'
                }`}
                style={{ color: s.titleColor }}
              >
                {headlineLine}
              </a>
            ) : (
              <div
                className={`font-semibold leading-snug break-words ${
                  s.format === 'strip'
                    ? 'text-base'
                    : isMobile || isSidebar
                      ? 'text-lg'
                      : 'text-xl'
                }`}
                style={{ color: s.titleColor }}
              >
                {headlineLine}
              </div>
            )}

            {descLine && (
              <p
                className="mt-1.5 text-sm leading-relaxed break-words"
                style={{ color: s.textColor }}
              >
                {descLine}
              </p>
            )}

            {!isHorizontal && (
              <>
                {promoText && (
                  <p
                    className="mt-2 text-xs font-semibold"
                    style={{ color: s.accentColor }}
                  >
                    {promoText}
                  </p>
                )}
                {visibleCallouts.length > 0 && (
                  <p
                    className="mt-1.5 text-xs leading-relaxed"
                    style={{ color: s.textColor }}
                  >
                    {visibleCallouts.join(' · ')}
                  </p>
                )}
                {visibleSnippetValues.length > 0 && (
                  <p
                    className="mt-1 text-xs leading-relaxed"
                    style={{ color: s.textColor }}
                  >
                    <span className="font-semibold">{ad.snippet.header}:</span>{' '}
                    {visibleSnippetValues.join(', ')}
                  </p>
                )}
              </>
            )}
          </div>

          {s.showCta && (
            <div className="shrink-0">
              {destinationUrl ? (
                <a
                  href={destinationUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap"
                  style={{
                    backgroundColor: s.accentColor,
                    color: s.ctaTextColor,
                    borderRadius: `${Math.min(s.borderRadius, 10)}px`,
                  }}
                >
                  <span>{s.ctaLabel.trim() || 'Visit Site'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: s.accentColor,
                    color: s.ctaTextColor,
                    borderRadius: `${Math.min(s.borderRadius, 10)}px`,
                  }}
                >
                  <span>{s.ctaLabel.trim() || 'Visit Site'}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {isHorizontal && (promoText || visibleCallouts.length > 0 || visibleSnippetValues.length > 0) && (
          <div
            className="mt-3 pt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
            style={{
              borderTop: `1px solid ${s.borderColor}`,
              color: s.textColor,
            }}
          >
            {promoText && (
              <span className="font-semibold" style={{ color: s.accentColor }}>
                {promoText}
              </span>
            )}
            {visibleCallouts.length > 0 && <span>{visibleCallouts.join(' · ')}</span>}
            {visibleSnippetValues.length > 0 && (
              <span>
                <span className="font-semibold">{ad.snippet.header}:</span>{' '}
                {visibleSnippetValues.join(', ')}
              </span>
            )}
          </div>
        )}

        {visibleSitelinks.length > 0 && s.format !== 'strip' && (
          <div
            className={`mt-4 pt-3 grid gap-3 ${
              isMobile || isSidebar ? 'grid-cols-1' : 'grid-cols-2'
            }`}
            style={{ borderTop: `1px solid ${s.borderColor}` }}
          >
            {visibleSitelinks.map((sl) => {
              const slUrl = sanitizeUrl(sl.url) || destinationUrl;
              const inner = (
                <>
                  <span
                    className="block text-sm font-semibold hover:underline"
                    style={{ color: s.titleColor }}
                  >
                    {sl.text}
                  </span>
                  {sl.desc1.trim() && (
                    <span
                      className="block text-xs mt-0.5 leading-snug"
                      style={{ color: s.textColor }}
                    >
                      {sl.desc1}
                    </span>
                  )}
                  {sl.desc2.trim() && !isSidebar && (
                    <span
                      className="block text-xs leading-snug"
                      style={{ color: s.textColor }}
                    >
                      {sl.desc2}
                    </span>
                  )}
                </>
              );
              return slUrl ? (
                <a
                  key={sl.id}
                  href={slUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="block min-w-0"
                >
                  {inner}
                </a>
              ) : (
                <div key={sl.id} className="min-w-0">
                  {inner}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
