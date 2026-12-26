import { state } from '../state.js';
import { GocabLogo, Icons } from '../icons.js';
import { renderInteractiveMap } from '../components/map.js';

function renderDriverNav(active) {
  return `
    <nav class="bottom-nav">
      <button class="nav-tab ${active === 'dashboard' ? 'active' : ''}" data-action="drv-nav" data-screen="dashboard">
        ${Icons.home}<span>Drive</span>
      </button>
      <button class="nav-tab ${active === 'earnings' ? 'active' : ''}" data-action="drv-nav" data-screen="earnings">
        ${Icons.clock}<span>Earnings</span>
      </button>
      <button class="nav-tab ${active === 'history' ? 'active' : ''}" data-action="drv-nav" data-screen="history">
        ${Icons.clock}<span>Trips</span>
      </button>
      <button class="nav-tab ${active === 'profile' ? 'active' : ''}" data-action="drv-nav" data-screen="profile">
        ${Icons.user}<span>Profile</span>
      </button>
    </nav>
  `;
}

export function renderDriverScreen() {
  const s = state.driverScreen;
  const driver = state.currentDriver || state.drivers[0];
  const drvInitials = driver.name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'DR';
  const pendingRide = state.rides.find(r => r.status === 'Requested');
  const activeTrip = state.driverActiveTrip;

  if (s === 'profile') {
    return `
      <div style="flex:1;display:flex;flex-direction:column;">
        <div class="app-header">
          <h2 class="hero-title" style="font-size:20px;">Driver Profile</h2>
          ${GocabLogo('sm', true)}
        </div>
        <div class="mobile-pad" style="flex:1;">
          <div class="card-box" style="display:flex;align-items:center;gap:14px;">
            <div style="width:52px;height:52px;border-radius:50%;background:var(--gc-navy);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;">${drvInitials}</div>
            <div>
              <div style="font-size:16px;font-weight:800;">${driver.name}</div>
              <div style="font-size:12px;color:var(--gc-text-muted);">${driver.phone} • ${driver.city || 'Mwingi'}</div>
              <span class="status-pill ${driver.status === 'Approved' ? 'status-completed' : 'status-accepted'}" style="margin-top:4px;">${driver.status || 'Pending'}</span>
            </div>
          </div>

          <div class="card-box">
            <div style="font-weight:800;font-size:13px;color:var(--gc-text-muted);text-transform:uppercase;margin-bottom:8px;">Vehicle Details</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13px;">
              <div><strong>Model:</strong><br/>${driver.vehicle}</div>
              <div><strong>Plate:</strong><br/>${driver.plate}</div>
              <div><strong>Category:</strong><br/>${driver.category}</div>
              <div><strong>Rating:</strong><br/>${driver.rating || 4.9} ★</div>
            </div>
          </div>

          <button class="btn-secondary" data-action="drv-nav" data-screen="documents">Upload NTSA & Insurance Docs</button>
          <button class="btn-danger" style="margin-top:auto;" data-action="logout">Log Out</button>
        </div>
      </div>
      ${renderDriverNav('profile')}
    `;
  }

  if (s === 'documents') {
    const docList = [
      { key: 'nationalId', title: 'Kenyan National ID (Front & Back)' },
      { key: 'drivingLicense', title: 'Valid Driving License (Class B/BCE)' },
      { key: 'ntsa', title: 'NTSA Inspection Certificate' },
      { key: 'insurance', title: 'PSV Comprehensive Insurance' }
    ];
    return `
      <div style="flex:1;display:flex;flex-direction:column;">
        <div class="app-header">
          <button class="app-avatar-btn" data-action="drv-nav" data-screen="profile">${Icons.arrowLeft}</button>
          <span class="section-heading">Document Submission</span>
          <div style="width:36px;"></div>
        </div>
        <div class="mobile-pad" style="flex:1;">
          <p style="font-size:13px;color:var(--gc-text-secondary);">Upload photos or PDFs of your compliance documents for verification.</p>
          ${docList.map(d => {
            const info = state.driverDocs[d.key] || { status: 'Pending', file: '' };
            return `
              <div class="card-box" style="display:flex;flex-direction:column;gap:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
                  <div style="font-size:13px;font-weight:800;color:var(--gc-navy);">${d.title}</div>
                  <span class="status-pill ${info.status === 'Verified' || info.status === 'Submitted' ? 'status-completed' : 'status-accepted'}">${info.status}</span>
                </div>
                <label style="display:inline-flex;align-items:center;gap:8px;font-size:12px;color:var(--gc-emerald);font-weight:700;cursor:pointer;">
                  <span>${info.file ? `Uploaded: ${info.file}` : 'Choose file to upload...'}</span>
                  <input type="file" accept="image/*,.pdf" style="display:none;" data-action="upload-doc" data-doc="${d.key}" />
                </label>
              </div>
            `;
          }).join('')}
          <button class="btn-primary" style="margin-top:auto;" data-action="drv-nav" data-screen="dashboard">Save & Return to Dashboard</button>
        </div>
      </div>
    `;
  }

  if (s === 'dashboard') {
    const completedTotal = state.rides
      .filter(r => r.status === 'Completed' && r.driver === driver.name)
      .reduce((sum, r) => sum + r.fare, 0);

    return `
      <div style="flex:1;display:flex;flex-direction:column;">
        <div class="app-header">
          ${GocabLogo('sm', true)}
          <button class="online-toggle ${state.driverOnline ? 'online' : 'offline'}" data-action="toggle-driver-online">
            <span class="toggle-dot"></span>
            ${state.driverOnline ? 'Online' : 'Offline'}
          </button>
        </div>

        <div class="mobile-pad" style="padding-top:6px;flex:1;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div class="card-box" style="background:var(--gc-navy);color:#fff;">
              <div style="font-size:11px;color:#94A3B8;font-weight:700;">EARNINGS</div>
              <div style="font-size:21px;font-weight:800;margin-top:4px;">KSh ${(completedTotal || 3850).toLocaleString()}</div>
              <div style="font-size:11px;color:#5EEAD4;margin-top:2px;">${driver.plate}</div>
            </div>
            <div class="card-box">
              <div style="font-size:11px;color:var(--gc-text-muted);font-weight:700;">ACCEPTANCE</div>
              <div style="font-size:21px;font-weight:800;color:var(--gc-navy);margin-top:4px;">94%</div>
              <div style="font-size:11px;color:var(--gc-emerald);font-weight:700;margin-top:2px;">${driver.rating || 4.9} ★ Rating</div>
            </div>
          </div>

          ${renderInteractiveMap({ pickupId: 'mwingi-cbd', destinationId: 'mwingi-town', height: 170, showOverlayActions: false })}

          ${!state.driverOnline ? `
            <div class="card-box" style="text-align:center;padding:24px 16px;">
              <div style="font-weight:800;font-size:15px;color:var(--gc-navy);">You are currently Offline</div>
              <p style="font-size:12px;color:var(--gc-text-muted);margin:6px 0 12px;">Go online to receive incoming ride requests.</p>
              <button class="btn-primary" data-action="toggle-driver-online">Go Online Now</button>
            </div>
          ` : pendingRide ? `
            <div class="card-box" style="border:2px solid var(--gc-emerald);background:#FAFFFD;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="status-pill status-in-progress">New Ride Request • ${pendingRide.id}</span>
                <strong style="color:var(--gc-navy);">KSh ${pendingRide.fare}</strong>
              </div>
              <div style="font-size:14px;font-weight:800;color:var(--gc-navy);">${pendingRide.customer}</div>
              <div style="font-size:13px;font-weight:700;color:var(--gc-text-primary);margin-top:4px;">${pendingRide.pickup} → ${pendingRide.destination}</div>
              <div style="font-size:12px;color:var(--gc-text-secondary);margin-bottom:10px;">${pendingRide.category} • ${pendingRide.payment}</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <button class="btn-danger" style="padding:10px;" data-action="reject-trip" data-id="${pendingRide.id}">Reject</button>
                <button class="btn-primary" style="padding:10px;" data-action="accept-trip" data-id="${pendingRide.id}">Accept Ride</button>
              </div>
            </div>
          ` : `
            <div class="card-box" style="text-align:center;padding:20px 16px;">
              <div style="font-weight:800;font-size:14px;color:var(--gc-navy);">Waiting for ride requests...</div>
              <p style="font-size:12px;color:var(--gc-text-muted);margin-top:4px;">You are Online in ${driver.city || 'Mwingi'}. New customer requests appear here automatically.</p>
            </div>
          `}
        </div>
      </div>
      ${renderDriverNav('dashboard')}
    `;
  }

  if (s === 'ride-status' && activeTrip) {
    const nextLabel =
      activeTrip.status === 'Accepted' ? 'Start Trip (In Progress)' :
      activeTrip.status === 'In Progress' ? 'Complete Trip' : 'View Receipt';
    return `
      <div style="flex:1;display:flex;flex-direction:column;">
        <div class="app-header">
          <button class="app-avatar-btn" data-action="drv-nav" data-screen="dashboard">${Icons.arrowLeft}</button>
          <span class="section-heading">Active Trip • ${activeTrip.id}</span>
          <span class="status-pill status-${activeTrip.status.toLowerCase().replace(' ', '-')}">${activeTrip.status}</span>
        </div>

        ${renderInteractiveMap({ pickupId: 'mwingi-cbd', destinationId: 'mwingi-town', height: 175, showOverlayActions: false })}

        <div class="mobile-pad" style="flex:1;">
          <div class="card-box">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <div>
                <div style="font-size:16px;font-weight:800;color:var(--gc-navy);">${activeTrip.customer}</div>
                <div style="font-size:12px;color:var(--gc-text-muted);">KSh ${activeTrip.fare} • ${activeTrip.payment}</div>
              </div>
              <a class="app-avatar-btn" href="tel:+254712345678" title="Call Passenger">${Icons.phone}</a>
            </div>
            <div style="font-size:13px;padding-top:8px;border-top:1px solid var(--gc-border-light);">
              <div><strong>Pickup:</strong> ${activeTrip.pickup}</div>
              <div style="margin-top:4px;"><strong>Dropoff:</strong> ${activeTrip.destination}</div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;margin-top:auto;">
            <button class="btn-primary" data-action="driver-advance-trip">${nextLabel}</button>
            <button class="btn-danger" data-action="reject-trip" data-id="${activeTrip.id}">Cancel Trip</button>
          </div>
        </div>
      </div>
    `;
  }

  if (s === 'complete' && activeTrip) {
    const fee = Math.round(activeTrip.fare * state.commissionRate / 100);
    return `
      <div class="mobile-pad" style="flex:1;justify-content:space-between;text-align:center;">
        <div style="margin-top:24px;">
          <div style="width:68px;height:68px;border-radius:50%;background:var(--gc-emerald-soft);color:var(--gc-emerald);display:flex;align-items:center;justify-content:center;margin:0 auto 14px;">
            ${Icons.check}
          </div>
          <h2 class="hero-title">Trip Completed</h2>
          <p style="font-size:13px;color:var(--gc-text-secondary);margin-top:6px;">Payment via <strong>${activeTrip.payment}</strong></p>

          <div class="card-box" style="margin-top:20px;text-align:left;">
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
              <span>Total Fare</span><strong>KSh ${activeTrip.fare}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;color:var(--gc-text-muted);">
              <span>GoCab Fee (${state.commissionRate}%)</span><span>- KSh ${fee}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding-top:8px;border-top:1px solid var(--gc-border-light);font-size:16px;color:var(--gc-emerald);">
              <strong>Your Net Earnings</strong><strong>KSh ${activeTrip.fare - fee}</strong>
            </div>
          </div>
        </div>
        <button class="btn-primary" data-action="drv-nav" data-screen="dashboard">Back to Dashboard</button>
      </div>
    `;
  }

  if (s === 'earnings') {
    return `
      <div style="flex:1;display:flex;flex-direction:column;">
        <div class="app-header">
          <h2 class="hero-title" style="font-size:20px;">Earnings Summary</h2>
          ${GocabLogo('sm', true)}
        </div>
        <div class="mobile-pad" style="flex:1;">
          <div class="card-box" style="background:var(--gc-navy);color:#fff;">
            <div style="font-size:12px;color:#94A3B8;font-weight:700;">WEEKLY NET PAYOUT</div>
            <div style="font-size:30px;font-weight:800;margin:4px 0;">KSh 18,450</div>
            <div style="font-size:12px;color:#5EEAD4;">38 trips • ${100 - state.commissionRate}% driver share</div>
          </div>

          <div class="card-box">
            <div style="font-weight:800;font-size:14px;margin-bottom:10px;">Daily Breakdown (KSh)</div>
            ${[
              { day: 'Mon', amt: 2400 },
              { day: 'Tue', amt: 3100 },
              { day: 'Wed', amt: 2850 },
              { day: 'Thu', amt: 3600 },
              { day: 'Fri', amt: 3850 }
            ].map(d => `
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;font-size:12px;">
                <span style="width:32px;font-weight:700;">${d.day}</span>
                <div style="flex:1;height:10px;background:var(--gc-surface-muted);border-radius:99px;overflow:hidden;">
                  <div style="width:${Math.round(d.amt / 45)}%;height:100%;background:var(--gc-emerald);"></div>
                </div>
                <strong style="width:68px;text-align:right;">KSh ${d.amt}</strong>
              </div>
            `).join('')}
          </div>

          <button class="btn-primary" style="margin-top:auto;">Withdraw to M-Pesa (${driver.phone})</button>
        </div>
      </div>
      ${renderDriverNav('earnings')}
    `;
  }

  return `
    <div style="flex:1;display:flex;flex-direction:column;">
      <div class="app-header">
        <h2 class="hero-title" style="font-size:20px;">Trip History</h2>
        ${GocabLogo('sm', true)}
      </div>
      <div class="mobile-pad" style="flex:1;">
        ${state.rides.map(r => `
          <div class="card-box">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <span style="font-size:11px;color:var(--gc-text-muted);font-weight:700;">${r.id} • ${r.date}</span>
              <span class="status-pill status-${r.status.toLowerCase().replace(' ', '-')}">${r.status}</span>
            </div>
            <div style="font-size:14px;font-weight:800;color:var(--gc-navy);">${r.pickup} → ${r.destination}</div>
            <div style="display:flex;justify-content:space-between;margin-top:6px;font-size:12px;color:var(--gc-text-secondary);">
              <span>Passenger: ${r.customer}</span>
              <strong style="color:var(--gc-emerald);">+ KSh ${r.fare}</strong>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
    ${renderDriverNav('history')}
  `;
}
