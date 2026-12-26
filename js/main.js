import { state, setState, subscribe, calculateFare } from './state.js';
import { api } from './api.js';
import { KENYAN_LOCATIONS } from './data.js';
import { renderCustomerScreen } from './views/customer.js';
import { renderDriverScreen } from './views/driver.js';
import { renderAdminDashboard } from './views/admin.js';

const root = document.getElementById('app');
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('gocab_realtime') : null;

function persistRidesLocally() {
  try {
    localStorage.setItem('gocab_rides', JSON.stringify(state.rides));
  } catch {}
  if (channel) channel.postMessage({ type: 'rides_updated', rides: state.rides });
}

if (channel) {
  channel.onmessage = (e) => {
    if (e.data?.type === 'rides_updated') {
      const updated = e.data.rides;
      const active = state.activeRideId ? updated.find(r => r.id === state.activeRideId) : null;
      setState(s => {
        s.rides = updated;
        if (active) {
          s.activeRideStatus = active.status;
          if (active.status === 'Accepted' && s.customerScreen === 'searching') {
            s.customerScreen = 'assigned';
          } else if (active.status === 'Completed' && s.customerScreen === 'status') {
            s.customerScreen = 'complete';
          }
        }
      });
    }
  };
}

window.addEventListener('hashchange', () => {
  if (window.location.hash === '#admin') {
    setState({ studioMode: 'admin' });
  }
});

async function syncFromBackend() {
  try {
    const data = await api.bootstrap();
    const active = state.activeRideId ? data.rides.find(r => r.id === state.activeRideId) : null;
    setState(s => {
      s.backendConnected = true;
      s.customers = data.customers;
      s.drivers = data.drivers;
      s.categories = data.categories;
      s.rides = data.rides;
      s.payments = data.payments;
      s.commissionRate = data.commissionRate;
      s.mpesaPaybill = data.mpesaPaybill;
      if (active) {
        s.activeRideStatus = active.status;
        if (active.status === 'Accepted' && s.customerScreen === 'searching') {
          s.customerScreen = 'assigned';
        }
      }
    });
  } catch {
    setState({ backendConnected: false });
  }
}

// Poll backend every 3s during active rides or online driver mode
setInterval(() => {
  if (state.backendConnected && (state.customerScreen === 'searching' || state.customerScreen === 'status' || state.studioMode === 'driver')) {
    syncFromBackend();
  }
}, 3000);

function renderMobileApp(bodyHtml) {
  return `
    <div class="live-app-wrap">
      <div class="live-app-shell">
        <div class="phone-content">
          ${bodyHtml}
        </div>
      </div>
    </div>
  `;
}

function render() {
  if (state.studioMode === 'admin') {
    root.innerHTML = renderAdminDashboard();
    return;
  }
  const bodyHtml = state.studioMode === 'driver' ? renderDriverScreen() : renderCustomerScreen();
  root.innerHTML = renderMobileApp(bodyHtml);
}

// Delegated Click Events
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  if (action === 'cust-nav') {
    setState({ customerScreen: el.dataset.screen });
  } else if (action === 'drv-nav') {
    setState({ driverScreen: el.dataset.screen });
  } else if (action === 'admin-tab') {
    setState({ adminTab: el.dataset.tab });
  } else if (action === 'toggle-auth') {
    setState({ authMode: el.dataset.mode, authError: '' });
  } else if (action === 'select-role') {
    setState({ userRole: el.dataset.role, authError: '' });
  } else if (action === 'complete-auth') {
    const nameInput = document.getElementById('auth-name');
    const phoneInput = document.getElementById('auth-phone');
    const vehicleInput = document.getElementById('auth-vehicle');
    const plateInput = document.getElementById('auth-plate');
    const vcatInput = document.getElementById('auth-vcat');

    const enteredPhone = (phoneInput?.value || '').trim();
    const enteredName = (nameInput?.value || (state.authMode === 'login' ? 'GoCab User' : '')).trim();

    if (!enteredPhone || enteredPhone.replace(/\D/g, '').length < 9) {
      setState({ authError: 'Enter a valid Kenyan phone number (e.g. +254 712 345 678).' });
      return;
    }
    if (state.authMode === 'register' && !enteredName) {
      setState({ authError: 'Please enter your full name.' });
      return;
    }

    const updatedUser = {
      ...state.currentUser,
      name: enteredName || state.currentUser.name || 'GoCab User',
      phone: enteredPhone
    };

    let driverObj = null;
    if (state.userRole === 'driver') {
      driverObj = {
        id: 'DRV-' + Math.floor(200 + Math.random() * 700),
        name: updatedUser.name,
        phone: enteredPhone,
        city: 'Mwingi',
        vehicle: (vehicleInput?.value || 'Toyota Axio (White)').trim(),
        plate: (plateInput?.value || 'KDM 482Q').trim().toUpperCase(),
        category: vcatInput?.value || 'GoCab Standard',
        rating: 4.9,
        trips: 0,
        status: 'Pending',
        online: true
      };
    }

    try {
      localStorage.setItem('gocab_session', JSON.stringify({
        userRole: state.userRole,
        currentUser: updatedUser,
        currentDriver: driverObj
      }));
    } catch {}

    setState(s => {
      s.authError = '';
      s.isAuthenticated = true;
      s.currentUser = updatedUser;
      s.currentDriver = driverObj;
      s.mpesaPhone = enteredPhone;
      s.studioMode = s.userRole === 'driver' ? 'driver' : 'customer';
      s.customerScreen = 'home';
      s.driverScreen = 'dashboard';
      if (driverObj && !s.drivers.some(d => d.phone === driverObj.phone)) {
        s.drivers.unshift(driverObj);
      }
    });

    api.login({
      name: updatedUser.name,
      phone: enteredPhone,
      role: state.userRole,
      vehicle: driverObj?.vehicle,
      plate: driverObj?.plate,
      category: driverObj?.category
    }).then(res => {
      if (res.driver) {
        setState({ currentDriver: res.driver });
      }
      syncFromBackend();
    }).catch(() => {});
  } else if (action === 'logout') {
    try { localStorage.removeItem('gocab_session'); } catch {}
    setState({
      isAuthenticated: false,
      authError: '',
      currentDriver: null,
      studioMode: 'customer',
      customerScreen: 'auth'
    });
  } else if (action === 'admin-login') {
    const email = (document.getElementById('admin-email')?.value || '').trim();
    const pass = (document.getElementById('admin-pass')?.value || '').trim();
    if (email === 'admin@gocab.co.ke' && pass === 'admin2026') {
      sessionStorage.setItem('gocab_admin', '1');
      setState({ adminAuthenticated: true, authError: '' });
    } else {
      setState({ authError: 'Invalid admin credentials.' });
    }
  } else if (action === 'admin-logout') {
    sessionStorage.removeItem('gocab_admin');
    setState({ adminAuthenticated: false });
  } else if (action === 'select-category') {
    setState({ selectedCategory: el.dataset.cat });
  } else if (action === 'swap-locations') {
    setState(s => {
      const tmp = s.pickupId;
      s.pickupId = s.destinationId;
      s.destinationId = tmp;
    });
  } else if (action === 'reset-pickup') {
    setState({ pickupId: 'mwingi-cbd' });
  } else if (action === 'request-ride') {
    const p = KENYAN_LOCATIONS.find(l => l.id === state.pickupId)?.name || state.pickupId;
    const d = KENYAN_LOCATIONS.find(l => l.id === state.destinationId)?.name || state.destinationId;
    const catName = state.categories.find(c => c.id === state.selectedCategory)?.name || 'GoCab Standard';
    const fare = calculateFare(state.pickupId, state.destinationId, state.selectedCategory);
    const tempId = 'GC-' + Math.floor(1000 + Math.random() * 8999);

    const newRide = {
      id: tempId,
      customer: state.currentUser.name || 'GoCab Rider',
      driver: 'Unassigned',
      pickup: p,
      destination: d,
      category: catName,
      fare,
      payment: state.paymentMethod,
      status: 'Requested',
      date: 'Just now',
      rating: null
    };

    setState(s => {
      s.activeRideId = tempId;
      s.activeRideStatus = 'Requested';
      s.customerScreen = 'searching';
      s.rides.unshift(newRide);
    });
    persistRidesLocally();

    // Auto-match a driver after 3.5s if no Driver tab accepted it manually
    setTimeout(() => {
      const r = state.rides.find(x => x.id === tempId);
      if (state.customerScreen === 'searching' && r && r.status === 'Requested') {
        const drv = state.drivers[0];
        setState(s => {
          const target = s.rides.find(x => x.id === tempId);
          if (target) {
            target.status = 'Accepted';
            target.driver = drv.name;
          }
          s.activeRideStatus = 'Accepted';
          s.customerScreen = 'assigned';
        });
        persistRidesLocally();
        api.updateRideStatus(tempId, { status: 'Accepted', driver_id: drv.id, driver_name: drv.name }).catch(() => {});
      }
    }, 3500);

    api.createRide({
      customer_name: newRide.customer,
      pickup: p,
      destination: d,
      category: catName,
      fare,
      payment_method: state.paymentMethod
    }).then(res => {
      setState(s => {
        const target = s.rides.find(x => x.id === tempId);
        if (target) target.id = res.id;
        if (s.activeRideId === tempId) s.activeRideId = res.id;
      });
      persistRidesLocally();
    }).catch(() => {});
  } else if (action === 'cancel-ride') {
    const rid = state.activeRideId;
    setState(s => {
      const target = s.rides.find(x => x.id === rid);
      if (target) target.status = 'Cancelled';
      s.activeRideStatus = 'Cancelled';
      s.customerScreen = 'home';
      s.activeRideId = null;
    });
    persistRidesLocally();
    if (rid) api.updateRideStatus(rid, { status: 'Cancelled' }).catch(() => {});
  } else if (action === 'advance-ride-status') {
    const order = ['Requested', 'Accepted', 'In Progress', 'Completed'];
    const idx = order.indexOf(state.activeRideStatus);
    if (idx < order.length - 1) {
      const nextStatus = order[idx + 1];
      const rid = state.activeRideId;
      setState(s => {
        const target = s.rides.find(x => x.id === rid);
        if (target) target.status = nextStatus;
        s.activeRideStatus = nextStatus;
      });
      persistRidesLocally();
      if (rid) api.updateRideStatus(rid, { status: nextStatus }).catch(() => {});
    }
  } else if (action === 'select-payment') {
    setState({ paymentMethod: el.dataset.method });
  } else if (action === 'set-rating') {
    setState({ rideRating: Number(el.dataset.rating) });
  } else if (action === 'submit-rating') {
    const fare = calculateFare(state.pickupId, state.destinationId, state.selectedCategory);
    const rideId = state.activeRideId || 'GC-LIVE';
    const comment = document.getElementById('ride-comment')?.value || '';
    const finalize = async () => {
      try {
        if (state.paymentMethod === 'M-Pesa') {
          await api.stkPush({
            ride_id: rideId,
            customer_name: state.currentUser.name || 'GoCab Rider',
            phone: state.mpesaPhone || state.currentUser.phone,
            amount: fare
          });
        }
        if (state.activeRideId) {
          await api.updateRideStatus(state.activeRideId, { status: 'Completed', rating: state.rideRating, comment });
        }
        await syncFromBackend();
      } catch {}
      setState(s => {
        const target = s.rides.find(x => x.id === rideId);
        if (target) {
          target.status = 'Completed';
          target.rating = s.rideRating;
        }
        s.customerScreen = 'history';
        s.activeRideId = null;
      });
      persistRidesLocally();
    };
    finalize();
  } else if (action === 'toggle-driver-online') {
    setState({ driverOnline: !state.driverOnline });
    const drvId = state.currentDriver?.id || state.drivers[0]?.id;
    if (drvId) api.toggleDriverOnline(drvId).catch(() => {});
  } else if (action === 'accept-trip') {
    const rid = el.dataset.id;
    const drv = state.currentDriver || state.drivers[0];
    setState(s => {
      const target = s.rides.find(x => x.id === rid);
      if (target) {
        target.status = 'Accepted';
        target.driver = drv.name;
        s.driverActiveTrip = { ...target };
      }
      s.driverScreen = 'ride-status';
    });
    persistRidesLocally();
    if (rid) api.updateRideStatus(rid, { status: 'Accepted', driver_id: drv.id, driver_name: drv.name }).catch(() => {});
  } else if (action === 'reject-trip') {
    const rid = el.dataset.id;
    setState(s => {
      const target = s.rides.find(x => x.id === rid);
      if (target) target.status = 'Cancelled';
      s.driverActiveTrip = null;
      s.driverScreen = 'dashboard';
    });
    persistRidesLocally();
    if (rid) api.updateRideStatus(rid, { status: 'Cancelled' }).catch(() => {});
  } else if (action === 'driver-advance-trip') {
    const trip = state.driverActiveTrip;
    if (!trip) return;
    const nextStatus = trip.status === 'Accepted' ? 'In Progress' : 'Completed';
    setState(s => {
      const target = s.rides.find(x => x.id === trip.id);
      if (target) target.status = nextStatus;
      s.driverActiveTrip.status = nextStatus;
      if (nextStatus === 'Completed') s.driverScreen = 'complete';
    });
    persistRidesLocally();
    api.updateRideStatus(trip.id, { status: nextStatus }).catch(() => {});
  } else if (action === 'toggle-customer-status') {
    const id = el.dataset.id;
    setState(s => {
      const c = s.customers.find(x => x.id === id);
      if (c) c.status = c.status === 'Active' ? 'Suspended' : 'Active';
    });
    api.toggleCustomerStatus(id).then(syncFromBackend).catch(() => {});
  } else if (action === 'verify-driver') {
    const id = el.dataset.id;
    const decision = el.dataset.decision;
    setState(s => {
      const d = s.drivers.find(x => x.id === id);
      if (d) {
        d.status = decision;
        if (decision === 'Approved') {
          d.docs.ntsa = 'Verified';
          d.docs.insurance = 'Verified';
        }
      }
    });
    api.verifyDriver(id, decision).then(syncFromBackend).catch(() => {});
  }
});

// Delegated Change Events (Selects, File Uploads, Fare Inputs)
document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  if (action === 'change-pickup') {
    setState({ pickupId: el.value });
  } else if (action === 'change-dest') {
    setState({ destinationId: el.value });
  } else if (action === 'upload-doc') {
    const key = el.dataset.doc;
    const fileName = el.files?.[0]?.name || 'document.jpg';
    setState(s => {
      s.driverDocs[key] = { status: 'Submitted', file: fileName };
    });
  } else if (action === 'update-fare') {
    const catId = el.dataset.cat;
    const field = el.dataset.field;
    const val = Math.max(0, Number(el.value) || 0);
    const dbField = field === 'baseFare' ? 'base_fare' : field === 'perKm' ? 'per_km' : 'min_fare';
    setState(s => {
      const c = s.categories.find(x => x.id === catId);
      if (c) c[field] = val;
    });
    api.updateCategoryFare(catId, { [dbField]: val }).then(syncFromBackend).catch(() => {});
  } else if (action === 'update-commission') {
    const rate = Math.min(50, Math.max(0, Number(el.value) || 0));
    setState({ commissionRate: rate });
    api.updateSettings({ commission_rate: rate }).then(syncFromBackend).catch(() => {});
  }
});

subscribe(render);
render();
syncFromBackend();
