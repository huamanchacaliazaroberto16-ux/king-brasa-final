// ===== KING BRASA - BACKEND SERVER =====
// server.js
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const bodyParser = require('body-parser');

// ✅ CONECTAR A MONGODB
const connectDB = require('./config/database');
connectDB();

// ✅ IMPORTAR MODELOS
const User = require('./models/User');
const Menu = require('./models/Menu');
const Pedido = require('./models/Pedido');
const Reserva = require('./models/Reserva');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'kingbrasa_secret_key_2024';

// Middlewares
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// ❌ ELIMINADOS LOS ARRAYS EN MEMORIA
// Ya no necesitamos: let users = [...], let menu = [...], etc.

// ===== MIDDLEWARE DE AUTENTICACIÓN =====
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido' });
    }
    req.user = user;
    next();
  });
};

// Middleware para verificar admin
const isAdmin = (req, res, next) => {
  if (!req.user.admin) {
    return res.status(403).json({ error: 'Acceso denegado - Solo administradores' });
  }
  next();
};

// ===== RUTAS DE AUTENTICACIÓN =====

// Registro de usuario
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Todos los campos son requeridos' });
    }

    // Verificar si el usuario ya existe en MongoDB
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'El correo ya está registrado' });
    }

    // Hash de la contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // Crear nuevo usuario en MongoDB
    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      admin: false
    });

    await newUser.save();

    res.status(201).json({ 
      message: 'Usuario registrado exitosamente',
      user: { id: newUser._id, name: newUser.name, email: newUser.email }
    });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Login de usuario
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña requeridos' });
    }

    // Buscar usuario en MongoDB
    const user = await User.findOne({ email });
    
    // Usuario admin hardcodeado
    if (email === 'kingbrasa_admin' && password === '123456789') {
      const token = jwt.sign(
        { id: 'admin', email: 'kingbrasa_admin', admin: true },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      return res.json({
        message: 'Login exitoso',
        token,
        user: {
          id: 'admin',
          name: 'Administrador',
          email: 'kingbrasa_admin',
          admin: true
        }
      });
    }

    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // Verificar contraseña
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // Generar token JWT
    const token = jwt.sign(
      { id: user._id, email: user.email, admin: user.admin },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login exitoso',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        admin: user.admin
      }
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Verificar token
app.get('/api/auth/verify', authenticateToken, async (req, res) => {
  try {
    if (req.user.id === 'admin') {
      return res.json({
        user: {
          id: 'admin',
          name: 'Administrador',
          email: 'kingbrasa_admin',
          admin: true
        }
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        admin: user.admin
      }
    });
  } catch (error) {
    console.error('Error al verificar token:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// ===== RUTAS DEL MENÚ =====

// Obtener todo el menú
app.get('/api/menu', async (req, res) => {
  try {
    const menu = await Menu.find();
    res.json({ menu });
  } catch (error) {
    console.error('Error al obtener menú:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Obtener plato por ID
app.get('/api/menu/:id', async (req, res) => {
  try {
    const plato = await Menu.findById(req.params.id);
    if (!plato) {
      return res.status(404).json({ error: 'Plato no encontrado' });
    }
    res.json(plato);
  } catch (error) {
    console.error('Error al obtener plato:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Agregar plato al menú (solo admin)
app.post('/api/menu', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { cat, nombre, precio, img, descripcion } = req.body;

    if (!cat || !nombre || !precio) {
      return res.status(400).json({ error: 'Categoría, nombre y precio son requeridos' });
    }

    const newPlato = new Menu({
      cat,
      nombre,
      precio: parseFloat(precio),
      img: img || 'imagenes/placeholder.jpg',
      descripcion: descripcion || ''
    });

    await newPlato.save();
    res.status(201).json({ message: 'Plato agregado exitosamente', plato: newPlato });
  } catch (error) {
    console.error('Error al agregar plato:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Actualizar plato (solo admin)
app.put('/api/menu/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { cat, nombre, precio, img, descripcion } = req.body;
    
    const plato = await Menu.findByIdAndUpdate(
      req.params.id,
      { cat, nombre, precio: parseFloat(precio), img, descripcion },
      { new: true, runValidators: true }
    );

    if (!plato) {
      return res.status(404).json({ error: 'Plato no encontrado' });
    }

    res.json({ message: 'Plato actualizado exitosamente', plato });
  } catch (error) {
    console.error('Error al actualizar plato:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Eliminar plato (solo admin)
app.delete('/api/menu/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const plato = await Menu.findByIdAndDelete(req.params.id);

    if (!plato) {
      return res.status(404).json({ error: 'Plato no encontrado' });
    }

    res.json({ message: 'Plato eliminado exitosamente' });
  } catch (error) {
    console.error('Error al eliminar plato:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// ===== RUTAS DE CATEGORÍAS =====

app.get('/api/categorias', (req, res) => {
  const categorias = ["Pollos", "Entradas", "Parrillas", "Bebidas", "Postres"];
  res.json({ categorias });
});

app.post('/api/categorias', authenticateToken, isAdmin, (req, res) => {
  // Por ahora mantener categorías estáticas
  res.status(501).json({ message: 'Funcionalidad en desarrollo' });
});

// ===== RUTAS DE PEDIDOS =====

// Crear pedido
app.post('/api/pedidos', authenticateToken, async (req, res) => {
  try {
    const { nombre, telefono, direccion, metodoPago, platos, total } = req.body;

    if (!nombre || !telefono || !direccion || !metodoPago || !platos || !total) {
      return res.status(400).json({ error: 'Todos los campos son requeridos' });
    }

    const nuevoPedido = new Pedido({
      userId: req.user.id,
      nombre,
      telefono,
      direccion,
      metodoPago,
      platos,
      total: parseFloat(total),
      status: 'Pendiente'
    });

    await nuevoPedido.save();
    
    res.status(201).json({ 
      message: 'Pedido creado exitosamente', 
      pedido: nuevoPedido 
    });
  } catch (error) {
    console.error('Error al crear pedido:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Obtener todos los pedidos (solo admin)
app.get('/api/pedidos', authenticateToken, isAdmin, async (req, res) => {
  try {
    const pedidos = await Pedido.find().populate('userId', 'name email');
    res.json({ pedidos });
  } catch (error) {
    console.error('Error al obtener pedidos:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Obtener pedidos del usuario
app.get('/api/pedidos/mis-pedidos', authenticateToken, async (req, res) => {
  try {
    const userPedidos = await Pedido.find({ userId: req.user.id });
    res.json({ pedidos: userPedidos });
  } catch (error) {
    console.error('Error al obtener pedidos del usuario:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Actualizar estado del pedido (solo admin)
app.patch('/api/pedidos/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { status } = req.body;

    const pedido = await Pedido.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!pedido) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }

    res.json({ message: 'Estado actualizado', pedido });
  } catch (error) {
    console.error('Error al actualizar pedido:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Eliminar pedido (solo admin)
app.delete('/api/pedidos/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const pedido = await Pedido.findByIdAndDelete(req.params.id);

    if (!pedido) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }

    res.json({ message: 'Pedido eliminado exitosamente' });
  } catch (error) {
    console.error('Error al eliminar pedido:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// ===== RUTAS DE RESERVAS =====

// Crear reserva
app.post('/api/reservas', authenticateToken, async (req, res) => {
  try {
    const { nombre, email, fecha, hora, personas } = req.body;

    if (!nombre || !email || !fecha || !hora || !personas) {
      return res.status(400).json({ error: 'Todos los campos son requeridos' });
    }

    const nuevaReserva = new Reserva({
      userId: req.user.id,
      nombre,
      email,
      fecha,
      hora,
      personas: parseInt(personas),
      status: 'Pendiente'
    });

    await nuevaReserva.save();
    
    res.status(201).json({ 
      message: 'Reserva creada exitosamente', 
      reserva: nuevaReserva 
    });
  } catch (error) {
    console.error('Error al crear reserva:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Obtener todas las reservas (solo admin)
app.get('/api/reservas', authenticateToken, isAdmin, async (req, res) => {
  try {
    const reservas = await Reserva.find().populate('userId', 'name email');
    res.json({ reservas });
  } catch (error) {
    console.error('Error al obtener reservas:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Confirmar reserva (solo admin)
app.patch('/api/reservas/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const reserva = await Reserva.findByIdAndUpdate(
      req.params.id,
      { status: 'Confirmada' },
      { new: true }
    );

    if (!reserva) {
      return res.status(404).json({ error: 'Reserva no encontrada' });
    }

    res.json({ message: 'Reserva confirmada', reserva });
  } catch (error) {
    console.error('Error al confirmar reserva:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Eliminar reserva (solo admin)
app.delete('/api/reservas/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const reserva = await Reserva.findByIdAndDelete(req.params.id);

    if (!reserva) {
      return res.status(404).json({ error: 'Reserva no encontrada' });
    }

    res.json({ message: 'Reserva eliminada exitosamente' });
  } catch (error) {
    console.error('Error al eliminar reserva:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// ===== RUTAS DE ESTADÍSTICAS (solo admin) =====

app.get('/api/stats', authenticateToken, isAdmin, async (req, res) => {
  try {
    const pedidos = await Pedido.find();
    const users = await User.find({ admin: false });
    
    const totalPedidos = pedidos.length;
    const totalUsuarios = users.length;
    const totalVentas = pedidos.reduce((sum, p) => sum + p.total, 0);
    
    // Pedidos por categoría
    const pedidosPorCategoria = {};
    pedidos.forEach(pedido => {
      pedido.platos.forEach(plato => {
        const cat = plato.cat || 'Sin categoría';
        pedidosPorCategoria[cat] = (pedidosPorCategoria[cat] || 0) + 1;
      });
    });

    res.json({
      totalPedidos,
      totalUsuarios,
      totalVentas,
      pedidosPorCategoria,
      ultimosPedidos: pedidos.slice(-5).reverse()
    });
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// ===== RUTA PRINCIPAL =====
app.get('/', (req, res) => {
  res.json({ 
    message: 'API de King Brasa - Delivery de Pollos a la Brasa',
    version: '1.0.0',
    mongodb: 'Conectado'
  });
});

// ===== INICIAR SERVIDOR =====
app.listen(PORT, () => {
  console.log(`🔥 Servidor King Brasa corriendo en http://localhost:${PORT}`);
  console.log(`📱 API lista para recibir pedidos`);
});