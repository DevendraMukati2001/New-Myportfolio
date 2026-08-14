const header =document.querySelector('header');
window.addEventListener("scroll",function(){
    header.classList.toggle("sticky", window.scrollY > 100)
})
var typed = new Typed(".texted", {
    strings:['Software Developer','Web Developer','Application developer'],
    typeSpeed:100,
    backSpeed:100,
    backDelay:1000,
    loop:true
})

let menu = document.querySelector('#menu-icon');
let navlist = document.querySelector('.navlist');


menu.onclick =()=>{
    menu.classList.toggle('bx-x');
    navlist.classList.toggle('open');
}
window.onscroll =()=>{
    menu.classList.remove('bx-x');
    navlist.classList.remove('open');
   
}

// Constellation/Network Background Animation
const particlesContainer = document.getElementById('particles');
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d');
particlesContainer.appendChild(canvas);

let particles = [];
const particleCount = 80;
const connectionDistance = 150;
const mouseDistance = 200;

let mouse = {
    x: null,
    y: null
};

// Handle window resize
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Track mouse position
window.addEventListener('mousemove', (e) => {
    mouse.x = e.x;
    mouse.y = e.y;
});

window.addEventListener('mouseout', () => {
    mouse.x = null;
    mouse.y = null;
});

// Particle class
class Particle {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.vx = (Math.random() - 0.5) * 0.5;
        this.vy = (Math.random() - 0.5) * 0.5;
        this.size = Math.random() * 2 + 1;
        this.color = `rgba(14, 239, 255, ${Math.random() * 0.5 + 0.2})`;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;

        // Bounce off edges
        if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
        if (this.y < 0 || this.y > canvas.height) this.vy *= -1;

        // Mouse interaction
        if (mouse.x != null) {
            let dx = mouse.x - this.x;
            let dy = mouse.y - this.y;
            let distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < mouseDistance) {
                const forceDirectionX = dx / distance;
                const forceDirectionY = dy / distance;
                const force = (mouseDistance - distance) / mouseDistance;
                const directionX = forceDirectionX * force * 0.5;
                const directionY = forceDirectionY * force * 0.5;
                
                this.vx += directionX;
                this.vy += directionY;
            }
        }
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
    }
}

// Initialize particles
function init() {
    particles = [];
    for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle());
    }
}

// Draw connections between particles
function drawConnections() {
    for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
            let dx = particles[i].x - particles[j].x;
            let dy = particles[i].y - particles[j].y;
            let distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < connectionDistance) {
                let opacity = 1 - (distance / connectionDistance);
                ctx.strokeStyle = `rgba(14, 239, 255, ${opacity * 0.3})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(particles[i].x, particles[i].y);
                ctx.lineTo(particles[j].x, particles[j].y);
                ctx.stroke();
            }
        }
    }
}

// Draw connections to mouse
function drawMouseConnections() {
    if (mouse.x != null) {
        for (let i = 0; i < particles.length; i++) {
            let dx = mouse.x - particles[i].x;
            let dy = mouse.y - particles[i].y;
            let distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < mouseDistance) {
                let opacity = 1 - (distance / mouseDistance);
                ctx.strokeStyle = `rgba(147, 112, 219, ${opacity * 0.5})`;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(mouse.x, mouse.y);
                ctx.lineTo(particles[i].x, particles[i].y);
                ctx.stroke();
            }
        }
    }
}

// Animation loop
function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    for (let i = 0; i < particles.length; i++) {
        particles[i].update();
        particles[i].draw();
    }
    
    drawConnections();
    drawMouseConnections();
    
    requestAnimationFrame(animate);
}

init();
animate();





