import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import './LegalIndex.css';

/**
 * Artwork Purchase Terms — Nigeria buyer & seller agreement for KRE8 gallery sales.
 * Based on the KRE8 Artwork Purchase Terms template (electronic acceptance).
 */
export default function ArtworkPurchaseTerms() {
  return (
    <div className="legal-hub">
      <Helmet>
        <title>Artwork Purchase Terms & Conditions · KRE8</title>
        <meta
          name="description"
          content="Terms and conditions of sale for artwork purchased through KRE8 in Nigeria — buyer and seller agreement."
        />
      </Helmet>
      <div className="legal-hub-inner" style={{ maxWidth: 720 }}>
        <header className="legal-hub-header">
          <p className="legal-hub-kicker">KRE8 · Nigeria</p>
          <h1>Artwork Purchase Terms &amp; Conditions</h1>
          <p className="legal-hub-lead">
            Buyer and seller agreement for artwork sold through KRE8. Standard delivery within Nigeria:
            3–5 calendar days from confirmed payment and complete delivery details.
          </p>
          <p style={{ fontSize: 13, color: '#6b6a66' }}>
            <Link to="/legal">← All legal docs</Link>
          </p>
        </header>

        <article className="legal-doc" style={{ lineHeight: 1.55, fontSize: 15 }}>
          <p>
            These Terms and Conditions of Sale (the “Terms”) govern the purchase of an artwork listed
            through KRE8 (the “Gallery”). The contract for each sale is between the purchaser (“Buyer”)
            and the artist, owner or authorised seller identified in the listing or order confirmation
            (“Seller”). KRE8 facilitates listing and purchase but is not the Seller unless a listing
            expressly identifies KRE8 as the Seller.
          </p>

          <h2>1. Definitions and scope</h2>
          <p>
            <strong>Artwork</strong> means the original painting, drawing, photograph, print, digital
            work or other creative work in the listing. <strong>Purchase Price</strong> means the price
            shown at checkout together with any delivery fee or other charge disclosed before payment.
            Delivery periods are in calendar days.
          </p>

          <h2>2. Description, condition and listing</h2>
          <p>
            The Seller must provide an accurate description (title, medium, materials, dimensions, year,
            edition, condition) and disclose known material defects. The Artwork delivered must match the
            listing in material respects. Ordinary colour or handmade variation is not a material
            difference. Reproductions, editions or used works must be clearly identified before purchase.
          </p>

          <h2>3. Price, payment and confirmation</h2>
          <p>
            The Buyer pays the Purchase Price and disclosed charges via the method at checkout. An order
            is confirmed when acceptance and successful payment are confirmed. No undisclosed fee may be
            added after checkout. Delivery charges must be disclosed before payment (on KRE8, after you
            enter an address on framed-print checkout).
          </p>

          <h2>4. Seller’s authority and authenticity</h2>
          <p>
            The Seller warrants they own the Artwork or are authorised to sell it, and that statements
            about authorship and authenticity are not misleading. Where a Certificate of Authenticity is
            stated, the Seller must provide it.
          </p>

          <h2>5. Ownership and copyright</h2>
          <p>
            Subject to full payment, ownership of the physical Artwork transfers to the Buyer. Purchase
            does not transfer copyright or reproduction rights unless a separate written agreement says
            so. The Buyer may privately display the work but must not commercially exploit it without the
            copyright owner’s permission. Digital purchases grant only the access and usage rights stated
            in the listing.
          </p>

          <h2>6. Delivery and collection</h2>
          <p>
            Standard delivery within Nigeria is <strong>3–5 calendar days</strong> from successful
            payment and complete delivery details. If framing or special preparation is required, a
            different estimate must be disclosed before payment. The Buyer must provide accurate address
            details. Inspect packages promptly and report transit damage as soon as reasonably practicable.
          </p>

          <h2>7. Risk and damage</h2>
          <p>
            Where the Seller or Gallery arranges delivery, responsibility for loss or damage before the
            Buyer obtains possession is as permitted by Nigerian law. Preserve packaging if goods arrive
            damaged.
          </p>

          <h2>8. Cancellations, returns and refunds</h2>
          <p>
            These Terms do not remove rights under Nigerian consumer protection law, including the
            Federal Competition and Consumer Protection Act 2018. Material mismatch, defect, or statutory
            return rights may entitle the Buyer to a remedy. Change-of-mind returns depend on any policy
            disclosed before purchase and do not affect statutory rights.
          </p>

          <h2>9. Digital artworks</h2>
          <p>
            The listing must state how digital files are delivered. Corrupted or inaccessible files should
            be reported promptly for a remedy required by the sale and applicable law.
          </p>

          <h2>10. Liability and privacy</h2>
          <p>
            Nothing excludes liability that cannot lawfully be limited under Nigerian law. Personal data
            at checkout is handled under KRE8’s <Link to="/privacy">Privacy Policy</Link> and applicable
            data protection law, for payment, delivery, support and legal records.
          </p>

          <h2>11. Disputes and governing law</h2>
          <p>
            Parties should try good-faith resolution first. These Terms are governed by the laws of the
            Federal Republic of Nigeria. Court proceedings may be brought in a court of competent
            jurisdiction in Nigeria, subject to consumer rights.
          </p>

          <h2>12. Electronic acceptance</h2>
          <p>
            No handwritten signature is required. Before payment, checkout requires an active action
            (unticked checkbox or clear “I Accept”). By accepting, the Buyer confirms they had the chance
            to read these Terms and agree to be bound for that purchase, subject to statutory rights.
            KRE8 may record the terms version, buyer identifier, artwork, order reference, and time of
            acceptance.
          </p>

          <p style={{ marginTop: 28, fontSize: 13, color: '#6b6a66' }}>
            Related: <Link to="/terms">Platform Terms</Link> · <Link to="/refunds">Refunds</Link> ·{' '}
            <Link to="/creator-agreement">Creator Agreement</Link>
          </p>
        </article>
      </div>
    </div>
  );
}
