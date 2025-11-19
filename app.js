// Ready-to-run app.js (paste into festchain_demo/app.js)
// -------------------------- INSTRUCTIONS --------------------------
// 1) Ensure Ganache is running at http://127.0.0.1:7545
// 2) Ensure you deployed FestManager.sol to Ganache (Remix -> Web3 Provider -> 127.0.0.1:7545)
// 3) If you deployed to a different address update `contractAddress` below
// 4) This script first attempts to fetch ABI from the uploaded file path
//    (runtime will transform the path to a URL). If that fails it uses the embedded ABI.
// 5) Open index.html in Chrome and open DevTools Console to see logs.
// -----------------------------------------------------------------

// Ganache RPC
const RPC_URL = "http://127.0.0.1:7545";
const web3 = new Web3(RPC_URL);

// Replace with your deployed contract address (you gave this earlier)
const contractAddress = "0xC71257B273Ba13a695CDB2b58752FCEd15613931";

// ABI URL (uploaded file path — tooling will transform it to URL as needed)
const ABI_URL = "/mnt/data/DOC-20251031-WA0109.."; // <-- runtime will rewrite this path to a usable URL

// Embedded ABI fallback (your provided ABI)
const EMBEDDED_ABI = [
	{
		"inputs":[
			{"internalType":"string","name":"_title","type":"string"},
			{"internalType":"string","name":"_date","type":"string"},
			{"internalType":"uint256","name":"_capacity","type":"uint256"}
		],
		"name":"createEvent",
		"outputs":[],
		"stateMutability":"nonpayable",
		"type":"function"
	},
	{"inputs":[],"stateMutability":"nonpayable","type":"constructor"},
	{"anonymous":false,"inputs":[{"indexed":false,"internalType":"uint256","name":"eventId","type":"uint256"},{"indexed":false,"internalType":"string","name":"title","type":"string"}],"name":"EventCreated","type":"event"},
	{"anonymous":false,"inputs":[{"indexed":false,"internalType":"uint256","name":"eventId","type":"uint256"},{"indexed":false,"internalType":"address","name":"attendee","type":"address"}],"name":"MarkedPresent","type":"event"},
	{"inputs":[{"internalType":"uint256","name":"_eventId","type":"uint256"},{"internalType":"address","name":"_attendee","type":"address"}],"name":"markPresent","outputs":[],"stateMutability":"nonpayable","type":"function"},
	{"anonymous":false,"inputs":[{"indexed":false,"internalType":"uint256","name":"eventId","type":"uint256"},{"indexed":false,"internalType":"address","name":"attendee","type":"address"}],"name":"Registered","type":"event"},
	{"inputs":[{"internalType":"uint256","name":"_eventId","type":"uint256"}],"name":"registerForEvent","outputs":[],"stateMutability":"nonpayable","type":"function"},
	{"inputs":[{"internalType":"uint256","name":"_eventId","type":"uint256"}],"name":"vote","outputs":[],"stateMutability":"nonpayable","type":"function"},
	{"anonymous":false,"inputs":[{"indexed":false,"internalType":"uint256","name":"eventId","type":"uint256"},{"indexed":false,"internalType":"address","name":"voter","type":"address"}],"name":"Voted","type":"event"},
	{"inputs":[],"name":"admin","outputs":[{"internalType":"address","name":"","type":"address"}],"stateMutability":"view","type":"function"},
	{"inputs":[],"name":"eventCount","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},
	{"inputs":[{"internalType":"uint256","name":"","type":"uint256"}],"name":"events","outputs":[{"internalType":"string","name":"title","type":"string"},{"internalType":"string","name":"date","type":"string"},{"internalType":"uint256","name":"capacity","type":"uint256"},{"internalType":"uint256","name":"registeredCount","type":"uint256"},{"internalType":"uint256","name":"voteCount","type":"uint256"},{"internalType":"bool","name":"active","type":"bool"}],"stateMutability":"view","type":"function"},
	{"inputs":[{"internalType":"uint256","name":"_eventId","type":"uint256"}],"name":"getEvent","outputs":[{"internalType":"string","name":"","type":"string"},{"internalType":"string","name":"","type":"string"},{"internalType":"uint256","name":"","type":"uint256"},{"internalType":"uint256","name":"","type":"uint256"},{"internalType":"uint256","name":"","type":"uint256"},{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"view","type":"function"},
	{"inputs":[{"internalType":"uint256","name":"","type":"uint256"},{"internalType":"address","name":"","type":"address"}],"name":"present","outputs":[{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"view","type":"function"},
	{"inputs":[{"internalType":"uint256","name":"","type":"uint256"},{"internalType":"address","name":"","type":"address"}],"name":"registered","outputs":[{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"view","type":"function"},
	{"inputs":[{"internalType":"uint256","name":"","type":"uint256"},{"internalType":"address","name":"","type":"address"}],"name":"voted","outputs":[{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"view","type":"function"}
];

// Globals
let contract;
let accounts = [];
let currentAccountIndex = 0; // default to account 0 (admin typically)

// Utility: try to fetch ABI from ABI_URL, else use embedded ABI
async function loadABI() {
  try {
    console.log("Attempting to fetch ABI from:", ABI_URL);
    const resp = await fetch(ABI_URL, {cache: "no-store"});
    if (!resp.ok) throw new Error("Fetch ABI failed: " + resp.status + " " + resp.statusText);
    const json = await resp.json();
    console.log("ABI loaded from file:", ABI_URL);
    return json;
  } catch (err) {
    console.warn("Could not load ABI from file path, falling back to embedded ABI. Reason:", err.message || err);
    return EMBEDDED_ABI;
  }
}

// Initialize: load ABI, create contract, load accounts, then load events
async function init() {
  try {
    console.log("Initializing FestChain app... connecting to RPC:", RPC_URL);
    if (!web3_currentProvider_ok()) {
      console.warn("Web3 provider looks unusual. Provider:", web3.currentProvider);
    }
    const abi = await loadABI();

    // create contract instance
    contract = new web3.eth.Contract(abi, contractAddress);
    console.log("Contract instance created at", contractAddress);

    // load accounts
    accounts = await web3.eth.getAccounts();
    console.log("Accounts from node:", accounts);
    if (!accounts || accounts.length === 0) {
      console.warn("No accounts returned from web3.eth.getAccounts(). Is Ganache running at " + RPC_URL + " ?");
    }

    // verify code is deployed at the address
    const code = await web3.eth.getCode(contractAddress);
    console.log("on-chain bytecode prefix:", code && code.length > 10 ? code.slice(0, 60) : code);
    if (!code || code === "0x") {
      console.error("No contract bytecode at the configured address. Likely causes: wrong address OR deployed to a different RPC/network. Please re-deploy and update contractAddress.");
      // expose contract anyway so user can try manual steps
    }

    // set default account index to 0 if available
    if (accounts && accounts.length > 0) currentAccountIndex = 0;

    // expose basic functions to window for console use
    window.setActiveAccount = setActiveAccount;
    window.createEvent = createEvent;
    window.registerForEvent = registerForEvent;
    window.voteFor = voteFor;
    window.markPresent = markPresent;
    window.loadEvents = loadEvents;
    window.accounts = accounts;

    // initial load
    await loadEvents();
    console.log("Init complete. Use setActiveAccount(idx) to change account, then call createEvent / registerForEvent / voteFor / markPresent.");
  } catch (err) {
    console.error("Init error:", err);
  }
}

// helper to check provider object shape
function web3_currentProvider_ok() {
  try {
    const p = web3.currentProvider;
    if (!p) return false;
    // basic check for HTTP provider host property or connection url
    return !!(p.host || p.connection || p.url || (typeof p.send === "function"));
  } catch (e) { return false; }
}

// set active account by index
function setActiveAccount(index) {
  if (!accounts || accounts.length === 0) {
    console.warn("No accounts loaded yet.");
    return;
  }
  if (index < 0 || index >= accounts.length) {
    console.error("Invalid index", index, "accounts length", accounts.length);
    return;
  }
  currentAccountIndex = index;
  console.log("Active account => index:", currentAccountIndex, "address:", accounts[currentAccountIndex]);
}

// Safe createEvent
async function createEvent(title, date, capacity) {
  try {
    if (!contract) throw new Error("Contract not initialized.");
    const from = accounts[currentAccountIndex];
    console.log("createEvent() from:", from, {title, date, capacity});
    const receipt = await contract.methods.createEvent(title, date, capacity).send({ from });
    console.log("createEvent tx receipt:", receipt);
    await loadEvents();
  } catch (err) {
    console.error("createEvent error:", err && err.message ? err.message : err);
  }
}

// Safe register
async function registerForEvent(eventId) {
  try {
    if (!contract) throw new Error("Contract not initialized.");
    const from = accounts[currentAccountIndex];
    console.log("registerForEvent() from:", from, "eventId:", eventId);
    const receipt = await contract.methods.registerForEvent(eventId).send({ from });
    console.log("registerForEvent tx receipt:", receipt);
    await loadEvents();
  } catch (err) {
    console.error("registerForEvent error:", err && err.message ? err.message : err);
  }
}

// Safe vote
async function voteFor(eventId) {
  try {
    if (!contract) throw new Error("Contract not initialized.");
    const from = accounts[currentAccountIndex];
    console.log("voteFor() from:", from, "eventId:", eventId);
    const receipt = await contract.methods.vote(eventId).send({ from });
    console.log("voteFor tx receipt:", receipt);
    await loadEvents();
  } catch (err) {
    console.error("voteFor error:", err && err.message ? err.message : err);
  }
}

// Safe markPresent (admin)
async function markPresent(eventId, attendee) {
  try {
    if (!contract) throw new Error("Contract not initialized.");
    const from = accounts[currentAccountIndex];
    console.log("markPresent() from:", from, "eventId:", eventId, "attendee:", attendee);
    const receipt = await contract.methods.markPresent(eventId, attendee).send({ from });
    console.log("markPresent tx receipt:", receipt);
    await loadEvents();
  } catch (err) {
    console.error("markPresent error:", err && err.message ? err.message : err);
  }
}

// safer loadEvents with diagnostics (ready to paste)
async function loadEvents() {
  try {
    if (!contract) {
      console.error("loadEvents: contract not initialized.");
      return;
    }

    console.log("loadEvents: contract address:", contract.options ? contract.options.address : "(no address)");
    const code = await web3.eth.getCode(contract.options.address);
    console.log("loadEvents: on-chain code prefix:", code ? code.slice(0,60) : code);
    if (!code || code === "0x") {
      console.error("No bytecode found at contract address. Re-deploy or fix contractAddress.");
      return;
    }

    // fetch count
    let countRaw;
    try {
      countRaw = await contract.methods.eventCount().call();
    } catch (err) {
      console.error("Error calling eventCount():", err);
      return;
    }
    const count = Number(countRaw);
    console.log("loadEvents: eventCount =", count);

    const listDiv = document.getElementById("eventsList");
    if (listDiv) listDiv.innerHTML = "";

    for (let i = 0; i < count; i++) {
      try {
        const e = await contract.methods.getEvent(i).call();
        // validate shape
        if (!e || !Array.isArray(e) || e.length < 6) {
          console.warn(`getEvent(${i}) returned unexpected shape:`, e);
          continue;
        }
        const eventObj = {
          id: i,
          title: e[0],
          date: e[1],
          capacity: Number(e[2]),
          registeredCount: Number(e[3]),
          voteCount: Number(e[4]),
          active: e[5]
        };
        console.log("Loaded event:", eventObj);

        if (listDiv) {
          const div = document.createElement("div");
          div.className = "card";
          div.innerHTML = `
            <div>
              <b>${escapeHtml(eventObj.title)}</b><br>
              <small>${escapeHtml(eventObj.date)}</small><br>
              Capacity: ${eventObj.registeredCount}/${eventObj.capacity}<br>
              Votes: ${eventObj.voteCount}
            </div>
            <div>
              <button onclick="registerForEvent(${i})">Register</button><br/><br/>
              <button onclick="voteFor(${i})">Vote</button>
            </div>
          `;
          listDiv.appendChild(div);
        }
      } catch (innerErr) {
        console.error(`Error reading getEvent(${i}):`, innerErr);
        // continue so rest still loads
      }
    }
  } catch (err) {
    console.error("loadEvents top-level error:", err);
  }
}

// simple HTML escape to avoid injection when rendering on demo page
function escapeHtml(str) {
  if (!str && str !== "") return "";
  return String(str).replace(/[&<>"'`=\/]/g, function(s) {
    return ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','/':'&#x2F;','`':'&#x60;','=':'&#x3D;'
    })[s];
  });
}

// auto-refresh every 2.5s to keep UI live during demo
setInterval(() => { if (typeof loadEvents === "function") loadEvents().catch(()=>{}); }, 2500);

// start initialization
init();