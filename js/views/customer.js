import { KENYAN_LOCATIONS } from '../data.js';
import { state, calculateFare } from '../state.js';
import { GocabLogo, CarIllustration, Icons } from '../icons.js';
import { renderInteractiveMap } from '../components/map.js';

function renderBottomNav(activeTab) {
  return `
    <nav class="bottom-nav">
      <button class="nav-tab ${activeTab === 'home' ? 'active' : ''}" data-action="cust-nav" data-screen="home">
        ${Icons.home}
        <span>Home</span>
      </button>
      <button class="nav-tab ${activeTab === 'history' ? 'active' : ''}" data-action="cust-nav" data-screen="history">
        ${Icons.clock}
        <span>Activity</span>
      </button>
      <button class="nav-tab ${activeTab === 'profile' ? 'active' : ''}" data-action="cust-nav" data-screen="profile">
        ${Icons.user}
        <span>Account</span>
      </button>
    </nav>
  `;
}

function renderBackHeader(title, backScreen) {
  return `
    <div class="app-header" style="border-bottom:1px solid var(--gc-border-light);padding-bottom:12px;">
      <button class="app-avatar-btn" data-action="cust-nav" data-screen="${backScreen}">${Icons.arrowLeft}</button>
      <span class="section-heading">${title}</span>
      <div style="width:36px;"></div>
    </div>
  `;
}

function getRouteStats(pickupId, destId) {
  const p = KENYAN_LOCATIONS.find(l => l.id === pickupId) || KENYAN_LOCATIONS[0];
  const d = KENYAN_LOCATIONS.find(l => l.id === destId) || KENYAN_LOCATIONS[1];
  if (p.id === d.id) return { km: 1.5, mins: 5 };
  const distPx = Math.hypot(p.x - d.x, p.y - d.y);
  const km = Math.max(2.1, +(distPx / 28).toFixed(1));
  const mins = Math.max(6, Math.round(km * 2.4));
  return { km, mins };
}

export function renderCustomerScreen() {
  const s = state.customerScreen;
  const pickup = KENYAN_LOCATIONS.find(l => l.id === state.pickupId) || KENYAN_LOCATIONS[0];
  const dest = KENYAN_LOCATIONS.find(l => l.id === state.destinationId) || KENYAN_LOCATIONS[1];
  const cat = state.categories.find(c => c.id === state.selectedCategory) || state.categories[1];
  const fare = calculateFare(state.pickupId, state.destinationId, state.selectedCategory);
  const routeStats = getRouteStats(state.pickupId, state.destinationId);

  const activeRide = state.rides.find(r => r.id === state.activeRideId);
  const assignedDriver =
    state.drivers.find(d => d.name === activeRide?.driver) || state.drivers[0];

  if (s === 'auth') {
    return `
      <div class="mobile-pad" style="flex:1;justify-content:space-between;background:linear-gradient(180deg, #F4F8F6 0%, #FFFFFF 34%);">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0 18px;">
            ${GocabLogo('md', true)}
            <span class="status-pill status-in-progress">Kenya • KSh</span>
          </div>
          <h2 class="hero-title" style="margin-bottom:4px;">${state.authMode === 'login' ? 'Welcome back' : 'Create your GoCab account'}</h2>
          <p style="font-size:13px;color:var(--gc-text-secondary);margin-bottom:14px;">Book rides or drive across Kenya with M-Pesa & Cash.</p>

          <div style="display:flex;gap:8px;background:var(--gc-surface-muted);padding:4px;border-radius:12px;margin-bottom:14px;">
            <button style="flex:1;border:none;padding:9px;border-radius:9px;font-weight:700;font-size:13px;cursor:pointer;background:${state.authMode === 'register' ? '#fff' : 'transparent'};color:var(--gc-navy);" data-action="toggle-auth" data-mode="register">Create Account</button>
            <button style="flex:1;border:none;padding:9px;border-radius:9px;font-weight:700;font-size:13px;cursor:pointer;background:${state.authMode === 'login' ? '#fff' : 'transparent'};color:var(--gc-navy);" data-action="toggle-auth" data-mode="login">Sign In</button>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            <div>
              <label class="field-label">Account Type</label>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <button class="card-box" style="text-align:center;cursor:pointer;padding:10px;border:2px solid ${state.userRole === 'customer' ? 'var(--gc-emerald)' : 'var(--gc-border)'};" data-action="select-role" data-role="customer">
                  <div style="font-weight:800;font-size:13px;color:var(--gc-navy);">Customer</div>
                  <div style="font-size:11px;color:var(--gc-text-muted);">Book rides</div>
                </button>
                <button class="card-box" style="text-align:center;cursor:pointer;padding:10px;border:2px solid ${state.userRole === 'driver' ? 'var(--gc-emerald)' : 'var(--gc-border)'};" data-action="select-role" data-role="driver">
                  <div style="font-weight:800;font-size:13px;color:var(--gc-navy);">Driver</div>
                  <div style="font-size:11px;color:var(--gc-text-muted);">Drive & earn</div>
                </button>
              </div>
            </div>

            ${state.authMode === 'register' ? `
              <div>
                <label class="field-label">Full Name</label>
                <input id="auth-name" class="text-input" type="text" value="${state.currentUser.name || ''}" placeholder="e.g. Samuel Musyoki" />
              </div>
            ` : ''}

            <div>
              <label class="field-label">Phone Number (Kenya)</label>
              <input id="auth-phone" class="text-input" type="tel" value="${state.currentUser.phone || ''}" placeholder="+254 712 345 678" />
            </div>

            ${state.authMode === 'register' && state.userRole === 'driver' ? `
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <div>
                  <label class="field-label">Vehicle Model</label>
                  <input id="auth-vehicle" class="text-input" type="text" placeholder="Toyota Axio" />
                </div>
                <div>
                  <label class="field-label">Plate Number</label>
                  <input id="auth-plate" class="text-input" type="text" placeholder="KDM 482Q" />
                </div>
              </div>
              <div>
                <label class="field-label">Vehicle Category</label>
                <select id="auth-vcat" class="text-input">
                  <option value="GoCab Boda">GoCab Boda</option>
                  <option value="GoCab Standard" selected>GoCab Standard</option>
                  <option value="GoCab Comfort">GoCab Comfort</option>
                  <option value="GoCab XL">GoCab XL</option>
                </select>
              </div>
            ` : ''}

            ${state.authError ? `<div style="font-size:12px;color:var(--gc-danger);font-weight:700;">${state.authError}</div>` : ''}
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px;">
          <button class="btn-primary" data-action="complete-auth">
            ${state.authMode === 'login' ? 'Sign In' : 'Create Account'} as ${state.userRole === 'driver' ? 'Driver' : 'Customer'} ${Icons.arrowRight}
          </button>
        </div>
      </div>
    `;
  }

  if (s === 'home') {
    const homeName = state.currentUser.name || 'GoCab Rider';
    const homeInitials = homeName.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'GC';
    return `
      <div style="flex:1;display:flex;flex-direction:column;">
        <div class="app-header">
          ${GocabLogo('md', true)}
          <button class="app-avatar-btn" style="background:var(--gc-navy);color:#fff;font-weight:800;font-size:12px;" data-action="cust-nav" data-screen="profile" title="Account">
            ${homeInitials}
          </button>
        </div>

        <div style="padding:2px 20px 10px;display:flex;justify-content:space-between;align-items:baseline;">
          <h1 class="hero-title" style="font-size:22px;">Where are you going?</h1>
          <span style="font-size:12px;font-weight:700;color:var(--gc-emerald);">${routeStats.km} km • ~${routeStats.mins} min</span>
        </div>

        <div class="location-input-group">
          <div class="location-pill">
            ${Icons.pinGreen}
            <select data-action="change-pickup" aria-label="Pickup location">
              ${KENYAN_LOCATIONS.map(loc => `<option value="${loc.id}" ${loc.id === state.pickupId ? 'selected' : ''}>${loc.name} (${loc.area})</option>`).join('')}
            </select>
            <button class="location-pill-icon" data-action="reset-pickup" title="Use current location">${Icons.crosshair}</button>
          </div>
          <div class="location-pill">
            ${Icons.pinRed}
            <select data-action="change-dest" aria-label="Destination">
              ${KENYAN_LOCATIONS.map(loc => `<option value="${loc.id}" ${loc.id === state.destinationId ? 'selected' : ''}>${loc.name} (${loc.area})</option>`).join('')}
            </select>
            <button class="location-pill-icon" data-action="swap-locations" title="Swap pickup and destination">${Icons.swap}</button>
          </div>
        </div>

        ${renderInteractiveMap({ pickupId: state.pickupId, destinationId: state.destinationId, height: 155 })}

        <div style="padding:0 20px 6px;font-size:12px;font-weight:800;color:var(--gc-text-muted);text-transform:uppercase;letter-spacing:0.4px;">
          Select a Vehicle
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;padding:0 20px 12px;">
          ${state.categories.map(c => {
            const cFare = calculateFare(state.pickupId, state.destinationId, c.id);
            const isSel = c.id === state.selectedCategory;
            return `
              <div class="ride-card ${isSel ? 'selected' : ''}" style="margin:0;padding:10px 14px;" data-action="select-category" data-cat="${c.id}">
                <div class="ride-card-left">
                  ${CarIllustration(c.id)}
                  <div>
                    <div style="font-size:14px;font-weight:800;color:var(--gc-navy);display:flex;align-items:center;gap:6px;">
                      ${c.name}
                      ${isSel ? `<span style="color:var(--gc-emerald);font-size:12px;">✓</span>` : ''}
                    </div>
                    <div style="font-size:11px;color:var(--gc-text-muted);font-weight:600;">${c.eta} • ${c.seats}</div>
                  </div>
                </div>
                <div class="ride-card-price" style="font-size:15px;">KSh ${cFare}</div>
              </div>
            `;
          }).join('')}
        </div>

        <div style="padding:0 20px 14px;margin-top:auto;">
          <button class="btn-primary" data-action="cust-nav" data-screen="confirm">
            Book ${cat.name} • KSh ${fare} ${Icons.arrowRight}
          </button>
        </div>
      </div>
      ${renderBottomNav('home')}
    `;
  }

  if (s === 'confirm') {
    return `
      <div style="flex:1;display:flex;flex-direction:column;">
        ${renderBackHeader('Confirm Ride', 'home')}
        ${renderInteractiveMap({ pickupId: state.pickupId, destinationId: state.destinationId, height: 160, showOverlayActions: false })}
        <div class="mobile-pad" style="flex:1;">
          <div class="card-box">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
              ${Icons.pinGreen}
              <div>
                <div style="font-size:11px;color:var(--gc-text-muted);font-weight:700;">PICKUP</div>
                <div style="font-size:14px;font-weight:700;color:var(--gc-navy);">${pickup.name}, ${pickup.area}</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;">
              ${Icons.pinRed}
              <div>
                <div style="font-size:11px;color:var(--gc-text-muted);font-weight:700;">DESTINATION</div>
                <div style="font-size:14px;font-weight:700;color:var(--gc-navy);">${dest.name}, ${dest.area}</div>
              </div>
            </div>
          </div>

          <div class="card-box" style="display:flex;justify-content:space-between;align-items:center;">
            <div style="display:flex;align-items:center;gap:10px;">
              ${CarIllustration(cat.id)}
              <div>
                <div style="font-weight:800;font-size:14px;">${cat.name}</div>
                <div style="font-size:12px;color:var(--gc-text-muted);">${routeStats.km} km • ~${routeStats.mins} min</div>
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-weight:800;font-size:18px;color:var(--gc-navy);">KSh ${fare}</div>
              <div style="font-size:11px;color:var(--gc-emerald);font-weight:700;">${state.paymentMethod}</div>
            </div>
          </div>

          <button class="btn-secondary" data-action="cust-nav" data-screen="payment">
            Payment Method: ${state.paymentMethod} (Change)
          </button>

          <button class="btn-primary" style="margin-top:auto;" data-action="request-ride">
            Confirm & Request Ride ${Icons.arrowRight}
          </button>
        </div>
      </div>
    `;
  }

  if (s === 'searching') {
    return `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:space-between;padding:24px 20px;text-align:center;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          ${GocabLogo('sm', true)}
          <span class="status-pill status-requested">Requested</span>
        </div>

        <div>
          <div style="width:120px;height:120px;border-radius:50%;background:var(--gc-emerald-soft);margin:0 auto 22px;display:flex;align-items:center;justify-content:center;position:relative;">
            <div style="position:absolute;inset:0;border-radius:50%;border:2px solid var(--gc-emerald);" class="pulse-circle"></div>
            ${CarIllustration(cat.id)}
          </div>
          <h2 class="hero-title" style="font-size:21px;margin-bottom:8px;">Finding your ${cat.name}...</h2>
          <p style="font-size:13px;color:var(--gc-text-secondary);line-height:1.5;">
            Broadcasting request near <strong>${pickup.name}</strong> (KSh ${fare} via ${state.paymentMethod}).
          </p>
        </div>

        <button class="btn-danger" data-action="cancel-ride">Cancel Request</button>
      </div>
    `;
  }

  if (s === 'assigned') {
    const drvInitials = assignedDriver.name.split(' ').slice(0, 2).map(w => w[0]).join('');
    return `
      <div style="flex:1;display:flex;flex-direction:column;">
        ${renderBackHeader('Driver Assigned', 'home')}
        ${renderInteractiveMap({ pickupId: state.pickupId, destinationId: state.destinationId, height: 175, showOverlayActions: false })}
        <div class="mobile-pad" style="flex:1;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="status-pill status-accepted">${state.activeRideStatus} • Arriving in 4 min</span>
            <span style="font-weight:800;font-size:15px;color:var(--gc-navy);">KSh ${fare}</span>
          </div>

          <div class="card-box" style="display:flex;align-items:center;gap:14px;">
            <div style="width:54px;height:54px;border-radius:50%;background:var(--gc-navy);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;flex-shrink:0;">
              ${drvInitials}
            </div>
            <div style="flex:1;">
              <div style="font-size:16px;font-weight:800;color:var(--gc-navy);">${assignedDriver.name}</div>
              <div style="font-size:12px;color:var(--gc-text-secondary);display:flex;align-items:center;gap:4px;">
                ${Icons.star} <strong>${assignedDriver.rating}</strong> (${assignedDriver.trips} trips)
              </div>
              <div style="font-size:12px;color:var(--gc-text-muted);margin-top:3px;">${assignedDriver.vehicle}</div>
            </div>
            <div style="background:var(--gc-surface-muted);border:1px solid var(--gc-border);padding:6px 10px;border-radius:8px;font-weight:800;font-size:12px;color:var(--gc-navy);">
              ${assignedDriver.plate}
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <a class="btn-secondary" style="text-decoration:none;" href="tel:${assignedDriver.phone}">${Icons.phone} Call Driver</a>
            <button class="btn-secondary" data-action="cust-nav" data-screen="status">Live Status</button>
          </div>

          <button class="btn-primary" style="margin-top:auto;" data-action="cust-nav" data-screen="status">
            Track Ride Progress ${Icons.arrowRight}
          </button>
        </div>
      </div>
    `;
  }

  if (s === 'status') {
    const steps = ['Requested', 'Accepted', 'In Progress', 'Completed'];
    const curIdx = steps.indexOf(state.activeRideStatus);
    return `
      <div style="flex:1;display:flex;flex-direction:column;">
        ${renderBackHeader('Ride Status', 'assigned')}
        <div class="mobile-pad" style="flex:1;">
          <div class="card-box">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <span style="font-size:12px;color:var(--gc-text-muted);font-weight:700;">TRIP ${state.activeRideId || '#GC-LIVE'}</span>
              <span class="status-pill status-${state.activeRideStatus.toLowerCase().replace(' ', '-')}">${state.activeRideStatus}</span>
            </div>
            <div style="font-size:15px;font-weight:800;color:var(--gc-navy);">${pickup.name} → ${dest.name}</div>
            <div style="font-size:12px;color:var(--gc-text-secondary);margin-top:4px;">${cat.name} • KSh ${fare} (${state.paymentMethod})</div>
          </div>

          <div class="card-box" style="display:flex;flex-direction:column;gap:14px;">
            ${steps.map((st, idx) => {
              const done = curIdx >= idx && state.activeRideStatus !== 'Cancelled';
              return `
                <div style="display:flex;align-items:center;gap:12px;">
                  <div style="width:26px;height:26px;border-radius:50%;background:${done ? 'var(--gc-emerald)' : 'var(--gc-surface-muted)'};color:${done ? '#fff' : 'var(--gc-text-muted)'};display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;">
                    ${done ? Icons.check : idx + 1}
                  </div>
                  <div>
                    <div style="font-size:14px;font-weight:700;color:${done ? 'var(--gc-navy)' : 'var(--gc-text-muted)'};">${st}</div>
                    <div style="font-size:11px;color:var(--gc-text-muted);">${st === 'In Progress' ? 'En route to destination' : st === 'Completed' ? 'Arrived safely' : st === 'Accepted' ? assignedDriver.name + ' (' + assignedDriver.plate + ')' : 'Request sent'}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;margin-top:auto;">
            ${state.activeRideStatus === 'Completed' ? `
              <button class="btn-primary" data-action="cust-nav" data-screen="complete">Proceed to Payment & Rating ${Icons.arrowRight}</button>
            ` : `
              <button class="btn-primary" data-action="advance-ride-status">Update Trip Stage</button>
              <button class="btn-danger" data-action="cancel-ride">Cancel Ride</button>
            `}
          </div>
        </div>
      </div>
    `;
  }

  if (s === 'payment') {
    return `
      <div style="flex:1;display:flex;flex-direction:column;">
        ${renderBackHeader('Payment Method', 'confirm')}
        <div class="mobile-pad" style="flex:1;">
          <div class="card-box" style="background:var(--gc-navy);color:#fff;">
            <div style="font-size:12px;color:#94A3B8;font-weight:700;">ESTIMATED FARE</div>
            <div style="font-size:28px;font-weight:800;margin-top:4px;">KSh ${fare}</div>
          </div>

          <div class="card-box" style="cursor:pointer;border:2px solid ${state.paymentMethod === 'M-Pesa' ? 'var(--gc-emerald)' : 'var(--gc-border)'};" data-action="select-payment" data-method="M-Pesa">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="font-weight:800;font-size:15px;color:var(--gc-navy);">M-Pesa Express (STK Push)</div>
                <div style="font-size:12px;color:var(--gc-text-muted);">Paybill ${state.mpesaPaybill} • Instant confirmation</div>
              </div>
              <span class="status-pill status-in-progress">Recommended</span>
            </div>
            ${state.paymentMethod === 'M-Pesa' ? `
              <div style="margin-top:12px;">
                <label class="field-label">M-Pesa Phone Number</label>
                <input id="mpesa-phone-input" class="text-input" type="tel" value="${state.mpesaPhone || state.currentUser.phone}" />
              </div>
            ` : ''}
          </div>

          <div class="card-box" style="cursor:pointer;border:2px solid ${state.paymentMethod === 'Cash' ? 'var(--gc-emerald)' : 'var(--gc-border)'};" data-action="select-payment" data-method="Cash">
            <div style="font-weight:800;font-size:15px;color:var(--gc-navy);">Cash</div>
            <div style="font-size:12px;color:var(--gc-text-muted);">Pay driver directly in KSh upon arrival</div>
          </div>

          <button class="btn-primary" style="margin-top:auto;" data-action="cust-nav" data-screen="confirm">
            Save ${state.paymentMethod} Method ${Icons.arrowRight}
          </button>
        </div>
      </div>
    `;
  }

  if (s === 'complete') {
    return `
      <div class="mobile-pad" style="flex:1;text-align:center;justify-content:space-between;">
        <div>
          <div style="width:68px;height:68px;border-radius:50%;background:var(--gc-emerald-soft);color:var(--gc-emerald);display:flex;align-items:center;justify-content:center;margin:16px auto 14px;">
            ${Icons.check}
          </div>
          <h2 class="hero-title">You've arrived!</h2>
          <p style="font-size:13px;color:var(--gc-text-secondary);margin-top:6px;">Fare: <strong>KSh ${fare}</strong> via <strong>${state.paymentMethod}</strong></p>

          <div class="card-box" style="margin-top:20px;">
            <div style="font-size:13px;font-weight:700;color:var(--gc-navy);margin-bottom:10px;">Rate your trip with ${assignedDriver.name}</div>
            <div style="display:flex;justify-content:center;gap:10px;margin-bottom:14px;">
              ${[1, 2, 3, 4, 5].map(n => `
                <button style="border:none;background:${n <= state.rideRating ? 'var(--gc-warning-bg)' : 'var(--gc-surface-muted)'};padding:8px 10px;border-radius:10px;cursor:pointer;font-size:16px;" data-action="set-rating" data-rating="${n}">
                  ★
                </button>
              `).join('')}
            </div>
            <textarea id="ride-comment" class="text-input" rows="2" placeholder="Leave a compliment (e.g. Clean car, smooth driving)..."></textarea>
          </div>
        </div>

        <button class="btn-primary" data-action="submit-rating">
          ${state.paymentMethod === 'M-Pesa' ? `Pay KSh ${fare} via M-Pesa & Finish` : 'Submit Rating & Finish'}
        </button>
      </div>
    `;
  }

  if (s === 'history') {
    return `
      <div style="flex:1;display:flex;flex-direction:column;">
        <div class="app-header">
          <h2 class="hero-title" style="font-size:21px;">Your Activity</h2>
          ${GocabLogo('sm', true)}
        </div>
        <div class="mobile-pad" style="flex:1;">
          ${state.rides.map(r => `
            <div class="card-box">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <span style="font-size:12px;color:var(--gc-text-muted);font-weight:600;">${r.date}</span>
                <span class="status-pill status-${r.status.toLowerCase().replace(' ', '-')}">${r.status}</span>
              </div>
              <div style="font-size:14px;font-weight:800;color:var(--gc-navy);">${r.pickup} → ${r.destination}</div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px;color:var(--gc-text-secondary);">
                <span>${r.category} • ${r.payment}</span>
                <strong style="color:var(--gc-navy);font-size:14px;">KSh ${r.fare}</strong>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      ${renderBottomNav('history')}
    `;
  }

  // Customer Profile & Settings (Strict Role Separation — NO Driver/Admin links)
  const displayName = state.currentUser.name || 'GoCab Rider';
  const initials = displayName.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'GC';
  return `
    <div style="flex:1;display:flex;flex-direction:column;">
      <div class="app-header">
        <h2 class="hero-title" style="font-size:21px;">Account</h2>
        ${GocabLogo('sm', true)}
      </div>
      <div class="mobile-pad" style="flex:1;">
        <div class="card-box" style="display:flex;align-items:center;gap:14px;">
          <div style="width:52px;height:52px;border-radius:50%;background:var(--gc-navy);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;">${initials}</div>
          <div>
            <div style="font-size:16px;font-weight:800;color:var(--gc-navy);">${displayName}</div>
            <div style="font-size:12px;color:var(--gc-text-muted);">${state.currentUser.phone || '+254 712 345 678'}</div>
            <div style="font-size:12px;color:var(--gc-emerald);font-weight:700;">4.9 ★ Verified Rider</div>
          </div>
        </div>

        <div class="card-box" style="display:flex;flex-direction:column;gap:10px;">
          <div style="font-weight:800;font-size:12px;color:var(--gc-text-muted);text-transform:uppercase;">Saved Places</div>
          <div style="font-size:13px;"><strong>Home:</strong> Mwingi CBD, Kitui County</div>
          <div style="font-size:13px;"><strong>Work:</strong> Mwingi Level 4 Hospital</div>
        </div>

        <div class="card-box" style="display:flex;justify-content:space-between;align-items:center;">
          <div>
            <div style="font-weight:800;font-size:13px;color:var(--gc-navy);">Default Payment</div>
            <div style="font-size:12px;color:var(--gc-text-muted);">${state.paymentMethod}</div>
          </div>
          <button class="admin-btn-sm admin-btn-approve" data-action="cust-nav" data-screen="payment">Change</button>
        </div>

        <button class="btn-danger" style="margin-top:auto;" data-action="logout">Log Out</button>
      </div>
    </div>
    ${renderBottomNav('profile')}
  `;
}
