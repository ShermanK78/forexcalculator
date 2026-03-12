
    const API_KEY = 'ac3672b840msh83a171b3d0bfa01p14d347jsnd807d63cdb6b';
    const CONTRACT_SIZE = 100000;
    
    let prices = {};
    let currentInstrument = 'EUR/USD';
    let instrumentType = 'forex';
    let profitDirection = 'long';
    
    // Fetch Forex prices
    async function fetchForexPrice(pair) {
      const [from, to] = pair.split('/');
      const url = 'https://real-time-finance-data.p.rapidapi.com/currency-exchange-rate';
      
      try {
        const response = await fetch(`${url}?from_symbol=${from}&to_symbol=${to}&language=en`, {
          method: 'GET',
          headers: {
            'x-rapidapi-key': API_KEY,
            'x-rapidapi-host': 'real-time-finance-data.p.rapidapi.com'
          }
        });
        
        const data = await response.json();
        if (data.data && data.data.exchange_rate) {
          return parseFloat(data.data.exchange_rate);
        }
      } catch (error) {
        console.error('Forex fetch error:', error);
      }
      return null;
    }
    
    // Fetch Stock prices
    async function fetchStockPrice(symbol) {
      const url = 'https://real-time-finance-data.p.rapidapi.com/stock-quote-yahoo-finance';
      
      try {
        const response = await fetch(`${url}?symbol=${encodeURIComponent(symbol)}`, {
          method: 'GET',
          headers: {
            'x-rapidapi-key': API_KEY,
            'x-rapidapi-host': 'real-time-finance-data.p.rapidapi.com'
          }
        });
        
        const data = await response.json();
        if (data.data && data.data.price) {
          return parseFloat(data.data.price);
        }
      } catch (error) {
        console.error('Stock fetch error:', error);
      }
      return null;
    }
    
    // Fetch Metal prices
    async function fetchMetalPrices() {
      const url = 'https://gold-price-live.p.rapidapi.com/get_metal_prices';
      
      try {
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'x-rapidapi-key': API_KEY,
            'x-rapidapi-host': 'gold-price-live.p.rapidapi.com'
          }
        });
        
        const data = await response.json();
        const metalPrices = {};
        
        if (data.gold) metalPrices['XAU/USD'] = parseFloat(data.gold);
        if (data.silver) metalPrices['XAG/USD'] = parseFloat(data.silver);
        
        return metalPrices;
      } catch (error) {
        console.error('Metal fetch error:', error);
      }
      return {};
    }
    
    // Fetch all prices
    async function fetchAllPrices() {
      const btn = document.querySelector('.update-btn');
      const icon = document.getElementById('refresh-icon');
      btn.disabled = true;
      icon.classList.add('spin');
      
      try {
        const forexPairs = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'USD/CHF', 'AUD/USD', 'USD/CAD'];
        for (const pair of forexPairs) {
          const price = await fetchForexPrice(pair);
          if (price) prices[pair] = price;
        }
        
        const stocks = ['^GSPC', '^DJI', '^IXIC'];
        for (const symbol of stocks) {
          const price = await fetchStockPrice(symbol);
          if (price) prices[symbol] = price;
        }
        
        const metalPrices = await fetchMetalPrices();
        prices = { ...prices, ...metalPrices };
        
        updatePriceDisplay();
        document.getElementById('last-update').textContent = `Last updated: ${new Date().toLocaleTimeString()}`;
        
        if (prices[currentInstrument]) {
          updateInstrumentPrices(prices[currentInstrument]);
        }
      } catch (error) {
        console.error('Error fetching prices:', error);
        alert('Failed to fetch some prices. Please try again.');
      } finally {
        btn.disabled = false;
        icon.classList.remove('spin');
      }
    }
    
    function updatePriceDisplay() {
      if (prices[currentInstrument]) {
        document.getElementById('current-price').innerHTML = 
          `Current: <strong>${prices[currentInstrument].toFixed(4)}</strong>`;
      }
    }
    
    function updateInstrumentPrices(price) {
      const priceStr = price.toString();
      document.getElementById('margin-price').value = priceStr;
      document.getElementById('profit-entry').value = priceStr;
      document.getElementById('price-entry').value = priceStr;
      
      calculateMargin();
      calculateProfit();
      calculatePriceSize();
    }
    
    function handleInstrumentChange() {
      const select = document.getElementById('instrument');
      currentInstrument = select.value;
      
      if (currentInstrument.includes('/') && !currentInstrument.includes('XAU') && !currentInstrument.includes('XAG')) {
        instrumentType = 'forex';
      } else if (currentInstrument.includes('XAU') || currentInstrument.includes('XAG')) {
        instrumentType = 'metal';
      } else {
        instrumentType = 'index';
      }
      
      document.getElementById('instrument-type').textContent = instrumentType;
      updatePriceDisplay();
      
      if (prices[currentInstrument]) {
        updateInstrumentPrices(prices[currentInstrument]);
      }
      
      const showPip = instrumentType === 'forex' || instrumentType === 'metal';
      document.getElementById('pip-calculator').style.display = showPip ? 'block' : 'none';
      document.getElementById('pip-warning').style.display = showPip ? 'none' : 'block';
      document.getElementById('pipvalue-calculator').style.display = showPip ? 'block' : 'none';
      document.getElementById('pipvalue-warning').style.display = showPip ? 'none' : 'block';
    }
    
    function switchTab(tabName) {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      
      const activeTab = Array.from(document.querySelectorAll('.tab')).find(t => t.innerText.toLowerCase().includes(tabName));
      if (activeTab) activeTab.classList.add('active');
      
      document.getElementById(`tab-${tabName}`).classList.add('active');
    }
    
    function setDirection(dir) {
      profitDirection = dir;
      document.querySelectorAll('.direction-btn').forEach(b => b.classList.remove('active'));
      event.target.classList.add('active');
      calculateProfit();
    }
    
    function calculateMargin() {
      const lots = parseFloat(document.getElementById('margin-lots').value) || 0;
      const price = parseFloat(document.getElementById('margin-price').value) || 0;
      const leverage = parseFloat(document.getElementById('margin-leverage').value) || 1;
      
      let margin;
      if (instrumentType === 'forex' || instrumentType === 'metal') {
        margin = (lots * CONTRACT_SIZE * price) / leverage;
      } else {
        margin = (lots * price) / leverage;
      }
      
      document.getElementById('margin-result').textContent = `$${margin.toFixed(2)}`;
    }
    
    function calculateProfit() {
      const entry = parseFloat(document.getElementById('profit-entry').value) || 0;
      const exit = parseFloat(document.getElementById('profit-exit').value) || 0;
      const lots = parseFloat(document.getElementById('profit-lots').value) || 0;
      
      let profit;
      if (instrumentType === 'forex' || instrumentType === 'metal') {
        let priceDiff = profitDirection === 'long' ? exit - entry : entry - exit;
        const isJPYPair = currentInstrument.includes('JPY');
        const pipMultiplier = isJPYPair ? 0.01 : 0.0001;
        const pips = priceDiff / pipMultiplier;
        profit = pips * 10 * lots;
      } else {
        const priceDiff = profitDirection === 'long' ? exit - entry : entry - exit;
        profit = priceDiff * lots;
      }
      
      document.getElementById('profit-label').textContent = profit >= 0 ? 'Profit' : 'Loss';
      document.getElementById('profit-result').textContent = 
        `${profit >= 0 ? '+' : ''}$${profit.toFixed(2)}`;
    }
    
    function calculatePipSize() {
      const balance = parseFloat(document.getElementById('pip-account-size').value) || 0;
      const riskPct = parseFloat(document.getElementById('pip-risk-percent').value) || 0;
      const sl = parseFloat(document.getElementById('pip-stoploss').value) || 0;
      
      const riskAmount = balance * (riskPct / 100);
      document.getElementById('pip-risk-calc-display').textContent = `Risk Amount: $${riskAmount.toFixed(2)}`;

      let lotSize = 0;
      if (sl > 0 && (instrumentType === 'forex' || instrumentType === 'metal')) {
        lotSize = riskAmount / (sl * 10);
      }
      
      document.getElementById('pip-size-result').textContent = `${lotSize.toFixed(2)} lots`;
    }
    
    function calculatePriceSize() {
      const balance = parseFloat(document.getElementById('price-account-size').value) || 0;
      const riskPct = parseFloat(document.getElementById('price-risk-percent').value) || 0;
      const entry = parseFloat(document.getElementById('price-entry').value) || 0;
      const sl = parseFloat(document.getElementById('price-stoploss').value) || 0;
      
      const riskAmount = balance * (riskPct / 100);
      document.getElementById('price-risk-calc-display').textContent = `Risk Amount: $${riskAmount.toFixed(2)}`;

      let lotSize = 0;
      if (instrumentType === 'forex' || instrumentType === 'metal') {
        const priceDiff = Math.abs(entry - sl);
        const isJPYPair = currentInstrument.includes('JPY');
        const pipMultiplier = isJPYPair ? 0.01 : 0.0001;
        const pips = priceDiff / pipMultiplier;
        
        if (pips > 0) {
          lotSize = riskAmount / (pips * 10);
        }
      } else {
        const priceDiff = Math.abs(entry - sl);
        if (priceDiff > 0) {
          lotSize = riskAmount / priceDiff;
        }
      }
      
      const unit = instrumentType === 'index' ? 'contracts' : 'lots';
      document.getElementById('price-size-result').textContent = `${lotSize.toFixed(2)} ${unit}`;
    }
    
    function calculatePipValue() {
      const lots = parseFloat(document.getElementById('pipvalue-lots').value) || 0;
      const pipValue = 10 * lots;
      document.getElementById('pipvalue-result').textContent = `$${pipValue.toFixed(2)}`;
    }
    
    // Initialize
    calculateMargin();
    calculateProfit();
    calculatePipSize();
    calculatePriceSize();
    calculatePipValue();
