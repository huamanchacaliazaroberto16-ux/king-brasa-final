// api.js - Configuración de API para King Brasa
const API_URL = 'http://localhost:3000/api';

// Helper para hacer peticiones con token
async function fetchWithAuth(url, options = {}) {
  const token = localStorage.getItem('kingbrasa_token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers
  });

  return response;
}

// ===== AUTENTICACIÓN =====

async function login(email, password) {
  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (response.ok) {
      localStorage.setItem('kingbrasa_token', data.token);
      localStorage.setItem('cepasSession', JSON.stringify(data.user));
      alert('✅ ' + data.message);
      location.href = data.user.admin ? 'admin.html' : 'Cmenu.html';
    } else {
      alert('❌ ' + data.error);
    }
  } catch (error) {
    console.error('Error en login:', error);
    alert('❌ Error al conectar con el servidor');
  }
}

async function signUp(name, email, password) {
  try {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });

    const data = await response.json();

    if (response.ok) {
      alert('✅ ' + data.message);
      document.querySelector('#modalLogin input[name="email"]').value = email;
      document.querySelector('#modalLogin input[name="email"]').focus();
    } else {
      alert('❌ ' + data.error);
    }
  } catch (error) {
    console.error('Error en registro:', error);
    alert('❌ Error al conectar con el servidor');
  }
}

function logout() {
  localStorage.removeItem('kingbrasa_token');
  localStorage.removeItem('cepasSession');
  location.href = 'menu principal.html';
}

// ===== MENÚ =====

async function getMenu() {
  try {
    const response = await fetch(`${API_URL}/menu`);
    const data = await response.json();
    return data.menu;
  } catch (error) {
    console.error('Error al obtener menú:', error);
    return [];
  }
}

async function addMenuItem(plato) {
  try {
    const response = await fetchWithAuth(`${API_URL}/menu`, {
      method: 'POST',
      body: JSON.stringify(plato)
    });

    const data = await response.json();

    if (response.ok) {
      alert('✅ ' + data.message);
      return data.plato;
    } else {
      alert('❌ ' + data.error);
      return null;
    }
  } catch (error) {
    console.error('Error al agregar plato:', error);
    alert('❌ Error al conectar con el servidor');
    return null;
  }
}

async function updateMenuItem(id, plato) {
  try {
    const response = await fetchWithAuth(`${API_URL}/menu/${id}`, {
      method: 'PUT',
      body: JSON.stringify(plato)
    });

    const data = await response.json();

    if (response.ok) {
      return data.plato;
    } else {
      alert('❌ ' + data.error);
      return null;
    }
  } catch (error) {
    console.error('Error al actualizar plato:', error);
    return null;
  }
}

async function deleteMenuItem(id) {
  try {
    const response = await fetchWithAuth(`${API_URL}/menu/${id}`, {
      method: 'DELETE'
    });

    const data = await response.json();

    if (response.ok) {
      alert('✅ ' + data.message);
      return true;
    } else {
      alert('❌ ' + data.error);
      return false;
    }
  } catch (error) {
    console.error('Error al eliminar plato:', error);
    return false;
  }
}

// ===== PEDIDOS =====

async function createPedido(pedido) {
  try {
    const response = await fetchWithAuth(`${API_URL}/pedidos`, {
      method: 'POST',
      body: JSON.stringify(pedido)
    });

    const data = await response.json();

    if (response.ok) {
      return data.pedido;
    } else {
      alert('❌ ' + data.error);
      return null;
    }
  } catch (error) {
    console.error('Error al crear pedido:', error);
    alert('❌ Error al conectar con el servidor');
    return null;
  }
}

async function getPedidos() {
  try {
    const response = await fetchWithAuth(`${API_URL}/pedidos`);
    const data = await response.json();
    return data.pedidos;
  } catch (error) {
    console.error('Error al obtener pedidos:', error);
    return [];
  }
}

// Exportar funciones globalmente
window.login = login;
window.signUp = signUp;
window.logout = logout;
window.getMenu = getMenu;
window.addMenuItem = addMenuItem;
window.updateMenuItem = updateMenuItem;
window.deleteMenuItem = deleteMenuItem;
window.createPedido = createPedido;
window.getPedidos = getPedidos;