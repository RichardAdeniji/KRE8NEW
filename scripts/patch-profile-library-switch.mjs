/**
 * One-shot patch: Portfolio/CV card gets a Library switch button.
 * Run from repo root:
 *   node scripts/patch-profile-library-switch.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const profilePath = path.join(__dirname, '../src/pages/Profile.js');

let text = fs.readFileSync(profilePath, 'utf8');

if (text.includes('portfolioCardView')) {
  console.log('Already patched.');
  process.exit(0);
}

const oldImp = "import MyGigs from '../components/MyGigs';";
const newImp =
  "import MyGigs from '../components/MyGigs';\nimport ProfileLibraryPanel from '../components/ProfileLibraryPanel';";
if (!text.includes(oldImp)) {
  console.error('Could not find MyGigs import');
  process.exit(1);
}
text = text.replace(oldImp, newImp);

const oldState =
  "const [activeTab, setActiveTab] = useState('profile'); // profile, gigs";
const newState =
  "const [activeTab, setActiveTab] = useState('profile'); // profile, gigs\n  const [portfolioCardView, setPortfolioCardView] = useState('portfolio'); // portfolio | library";
if (!text.includes(oldState)) {
  console.error('Could not find activeTab state');
  process.exit(1);
}
text = text.replace(oldState, newState);

const oldHeader = `              <div className="content-card mobile-order-5">
                <h3 className="content-card-title">Portfolio/CV</h3>

                {/* Portfolio Items Grid */}
`;

const newHeader = `              <div className="content-card mobile-order-5 profile-portfolio-card">
                <div className="profile-portfolio-card-head">
                  <h3 className="content-card-title">
                    {portfolioCardView === 'library' ? 'Library' : 'Portfolio/CV'}
                  </h3>
                  {isCurrentUser && (
                    <button
                      type="button"
                      className="profile-portfolio-switch"
                      onClick={() =>
                        setPortfolioCardView((v) => (v === 'portfolio' ? 'library' : 'portfolio'))
                      }
                    >
                      {portfolioCardView === 'portfolio' ? 'Library' : 'Portfolio'}
                    </button>
                  )}
                </div>

                {portfolioCardView === 'library' && isCurrentUser ? (
                  <div className="profile-tab-panel">
                    <p className="profile-tab-lead">
                      Purchases stream on KRE8. Video and audio are not downloadable.
                    </p>
                    <ProfileLibraryPanel />
                  </div>
                ) : (
                <>
                {/* Portfolio Items Grid */}
`;

if (!text.includes(oldHeader)) {
  console.error('Could not find Portfolio card header (mobile-order-5)');
  process.exit(1);
}
text = text.replace(oldHeader, newHeader);

const oldClose = `                ) : null}
              </div>
            )}`;
const newClose = `                ) : null}
                </>
                )}
              </div>
            )}`;

if (!text.includes(oldClose)) {
  console.error('Could not find Portfolio card close');
  process.exit(1);
}
text = text.replace(oldClose, newClose);

fs.writeFileSync(profilePath, text);
console.log('Patched', profilePath);
console.log('Commit and push when ready:');
console.log('  git add src/pages/Profile.js && git commit -m "feat(profile): Library switch on Portfolio card" && git push');
