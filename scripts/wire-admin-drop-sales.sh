#!/usr/bin/env bash
# Restores AdminDashboard from a known-good commit, then adds Drop sales to the hamburger menu.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

GOOD_COMMIT="3eb86f303252ea97be13c63e50fef180aa2801ce"

echo "→ Restoring AdminDashboard.js and AdminDashboard.css from $GOOD_COMMIT"
git fetch origin 2>/dev/null || true
git checkout "$GOOD_COMMIT" -- src/pages/AdminDashboard.js src/pages/AdminDashboard.css

echo "→ Applying Drop sales menu patch"
if git apply --check patches/admin-drop-sales-menu.patch 2>/dev/null; then
  git apply patches/admin-drop-sales-menu.patch
else
  echo "Patch did not apply cleanly — applying with 3-way or manual fallback"
  git apply --3way patches/admin-drop-sales-menu.patch || {
    echo "Manual fallback: inserting Drop sales with sed"
    # Best-effort if patch context drifted
    if ! grep -q "AdminDropSales" src/pages/AdminDashboard.js; then
      sed -i "s|import { AdminDashboardSkeleton } from '../components/Skeleton';|import { AdminDashboardSkeleton } from '../components/Skeleton';\nimport AdminDropSales from '../components/admin/AdminDropSales';|" src/pages/AdminDashboard.js
    fi
    if ! grep -q "LuPackage" src/pages/AdminDashboard.js; then
      sed -i "s|  LuMail\n} from 'react-icons/lu';|  LuMail,\n  LuPackage\n} from 'react-icons/lu';|" src/pages/AdminDashboard.js
    fi
  }
fi

# Ensure success status pill exists for Drop sales
if ! grep -q "status-pill.success" src/pages/AdminDashboard.css; then
  cat >> src/pages/AdminDashboard.css << 'CSS'

/* Drop sales tab */
.admin-drop-sales-stats {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.admin-drop-sales-filters {
  flex-wrap: wrap;
}
.status-pill.success {
  background-color: rgba(36, 132, 79, 0.1);
  color: var(--color-leaf, #24844F);
  border-color: rgba(36, 132, 79, 0.25);
}
.status-pill.failed,
.status-pill.refunded {
  background-color: rgba(185, 28, 28, 0.1);
  color: #b91c1c;
  border-color: rgba(185, 28, 28, 0.2);
}
@media (max-width: 900px) {
  .admin-drop-sales-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 520px) {
  .admin-drop-sales-stats {
    grid-template-columns: 1fr;
  }
}
CSS
fi

echo "→ Done. Review changes, then:"
echo "   git add src/pages/AdminDashboard.js src/pages/AdminDashboard.css"
echo "   git commit -m 'feat(admin): Drop sales in hamburger menu'"
echo "   git push origin master"
echo ""
echo "Verify: /admin/dashboard → ☰ → Drop sales"
