/**
 * FOODORA Sri Lanka (Kandy) - Authentication Module (auth.js)
 * Implements frontend customer registration, login sessions, profile management,
 * password recovery, password change, address management, and protected route helpers.
 * LocalStorage keys:
 * - foodora_users
 * - foodora_current_user
 * - foodora_cart
 * - foodora_orders
 * - foodora_favourites
 * - foodora_addresses
 */

const Auth = {
  // Mobile validation for Sri Lanka (07XXXXXXXX, +947XXXXXXXX, or 947XXXXXXXX)
  normalizeMobile(rawPhone) {
    if (!rawPhone) return "";
    let cleaned = rawPhone.replace(/[\s\-()]/g, "").trim();
    if (cleaned.startsWith("+94")) {
      cleaned = "0" + cleaned.substring(3);
    } else if (cleaned.startsWith("94") && cleaned.length === 11) {
      cleaned = "0" + cleaned.substring(2);
    }
    return cleaned;
  },

  isValidSriLankanMobile(rawPhone) {
    const normalized = this.normalizeMobile(rawPhone);
    const lkRegex = /^07[01245678]\d{7}$/;
    return lkRegex.test(normalized);
  },

  isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
  },

  checkPasswordStrength(password) {
    if (!password) return { score: 0, text: "Too Short", color: "text-slate-400" };
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 1) return { score: 1, text: "Weak", color: "text-rose-500", percent: 25, barColor: "bg-rose-500" };
    if (score <= 3) return { score: 2, text: "Medium", color: "text-amber-500", percent: 60, barColor: "bg-amber-500" };
    return { score: 3, text: "Strong", color: "text-emerald-500", percent: 100, barColor: "bg-emerald-500" };
  },

  // Retrieve all registered users
  getUsers() {
    return FoodoraStorage.get("users", [
      {
        id: "usr_01",
        name: "Kasun Jayasuriya",
        email: "kasun.jayasuriya@example.lk",
        mobile: "0771234567",
        password: "Password123!",
        createdAt: "2026-11-20"
      }
    ]);
  },

  saveUsers(users) {
    FoodoraStorage.set("users", users);
  },

  // Register new customer
  register(name, email, mobile, password, confirmPassword, agreeTerms) {
    const cleanName = (name || "").trim();
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanMobile = this.normalizeMobile(mobile);

    if (!cleanName) return { success: false, message: "Please enter your full name." };
    if (!cleanEmail || !this.isValidEmail(cleanEmail)) return { success: false, message: "Please enter a valid email address." };
    if (!this.isValidSriLankanMobile(cleanMobile)) {
      return { success: false, message: "Please enter a valid Sri Lankan mobile number (e.g. 0771234567 or +94771234567)." };
    }
    if (!password || password.length < 6) {
      return { success: false, message: "Password must be at least 6 characters long." };
    }
    if (password !== confirmPassword) {
      return { success: false, message: "Passwords do not match. Please re-enter." };
    }
    if (!agreeTerms) {
      return { success: false, message: "You must accept the terms and conditions to register." };
    }

    const users = this.getUsers();

    // Check duplicate email
    if (users.some(u => u.email.toLowerCase() === cleanEmail)) {
      return { success: false, message: "An account with this email address already exists. Please login." };
    }

    // Check duplicate mobile
    if (users.some(u => this.normalizeMobile(u.mobile) === cleanMobile)) {
      return { success: false, message: "An account with this mobile number already exists. Please login." };
    }

    const newUser = {
      id: "usr_" + Date.now() + "_" + Math.random().toString(36).substr(2, 4),
      name: cleanName,
      email: cleanEmail,
      mobile: cleanMobile,
      password: password,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    this.saveUsers(users);

    return { success: true, message: "Registration successful! You can now log in.", user: newUser };
  },

  // Login using Email, Username, OR Mobile
  async login(identifier, password, rememberMe = true) {
    const cleanId = (identifier || "").trim();
    const cleanMobile = this.normalizeMobile(cleanId);
    const cleanEmail = cleanId.toLowerCase();

    if (!cleanId) return { success: false, message: "Please enter your username, email or Sri Lankan mobile number." };
    if (!password) return { success: false, message: "Please enter your password." };

    // 1. Direct Administrator Authentication Check
    if ((cleanEmail === "admin" || cleanEmail === "admin@aasha.lk" || cleanEmail === "admin@foodora.lk") && password === "admin123") {
      const adminUser = {
        id: "usr_admin",
        name: "System Administrator",
        username: "admin",
        email: "admin@aasha.lk",
        mobile: "+94 81 223 4567",
        role: "admin",
        rememberMe: !!rememberMe,
        loggedInAt: Date.now()
      };

      // Set session for customer site & admin portal
      FoodoraStorage.set("current_user", adminUser);
      localStorage.setItem("foodora_admin_user", JSON.stringify(adminUser));

      // Attempt to obtain backend JWT token if backend is running
      try {
        const backendRes = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier: "admin", password: "admin123" })
        });
        const backendData = await backendRes.json();
        if (backendData.success && backendData.token) {
          localStorage.setItem("foodora_admin_token", backendData.token);
        } else {
          localStorage.setItem("foodora_admin_token", "admin_offline_jwt_token_" + Date.now());
        }
      } catch (e) {
        localStorage.setItem("foodora_admin_token", "admin_offline_jwt_token_" + Date.now());
      }

      return {
        success: true,
        isAdmin: true,
        message: "Administrator authenticated! Redirecting to Admin Dashboard...",
        redirectUrl: "admin/index.html",
        user: adminUser
      };
    }

    // 2. Customer Authentication Check
    const users = this.getUsers();
    const user = users.find(u => 
      u.email.toLowerCase() === cleanEmail || 
      this.normalizeMobile(u.mobile) === cleanMobile ||
      (u.username && u.username.toLowerCase() === cleanEmail)
    );

    if (!user) {
      return { success: false, message: "No account found with this username, email or mobile number." };
    }

    if (user.password !== password) {
      return { success: false, message: "Incorrect password. Please try again." };
    }

    // Create customer session
    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role || "customer",
      rememberMe: !!rememberMe,
      loggedInAt: Date.now()
    };

    FoodoraStorage.set("current_user", sessionUser);

    // Update global profile record for compatibility
    FoodoraStorage.set("profile", {
      name: user.name,
      email: user.email,
      phone: user.mobile.startsWith("0") ? "+94 " + user.mobile.substring(1) : user.mobile,
      defaultAddress: "18 Dalada Veediya",
      city: "Kandy",
      avatar: ""
    });

    return {
      success: true,
      isAdmin: false,
      message: `Welcome back, ${user.name}!`,
      redirectUrl: "index.html",
      user: sessionUser
    };
  },

  // Logout current session (clears customer AND admin session data)
  logout() {
    FoodoraStorage.remove("current_user");
    FoodoraStorage.remove("admin_user");
    FoodoraStorage.remove("admin_token");
    sessionStorage.removeItem("foodora_redirect_after_login");

    if (typeof showToast === "function") {
      showToast("You have been logged out.", "info");
    }

    setTimeout(() => {
      window.location.href = "index.html";
    }, 400);
  },

  // Check login session
  getCurrentUser() {
    return FoodoraStorage.get("current_user", null);
  },

  isLoggedIn() {
    return this.getCurrentUser() !== null;
  },

  // Protect pages that require login
  requireAuth(redirectUrl = null) {
    if (!this.isLoggedIn()) {
      const target = redirectUrl || window.location.pathname.split("/").pop() || "index.html";
      sessionStorage.setItem("foodora_redirect_after_login", target);
      window.location.replace(`login.html?redirect=${encodeURIComponent(target)}`);
      return false;
    }
    return true;
  },

  // Update customer profile
  updateProfile(name, email, mobile) {
    const currentUser = this.getCurrentUser();
    if (!currentUser) return { success: false, message: "Not logged in" };

    const cleanName = (name || "").trim();
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanMobile = this.normalizeMobile(mobile);

    if (!cleanName) return { success: false, message: "Name cannot be empty." };
    if (!cleanEmail || !this.isValidEmail(cleanEmail)) return { success: false, message: "Valid email is required." };
    if (!this.isValidSriLankanMobile(cleanMobile)) return { success: false, message: "Valid Sri Lankan mobile is required." };

    const users = this.getUsers();
    // Check duplicates on other users
    const emailConflict = users.some(u => u.id !== currentUser.id && u.email.toLowerCase() === cleanEmail);
    if (emailConflict) return { success: false, message: "Another account is already using this email." };

    const mobileConflict = users.some(u => u.id !== currentUser.id && this.normalizeMobile(u.mobile) === cleanMobile);
    if (mobileConflict) return { success: false, message: "Another account is already using this mobile number." };

    // Update in users database
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    if (userIndex > -1) {
      users[userIndex].name = cleanName;
      users[userIndex].email = cleanEmail;
      users[userIndex].mobile = cleanMobile;
      this.saveUsers(users);
    }

    // Update session
    currentUser.name = cleanName;
    currentUser.email = cleanEmail;
    currentUser.mobile = cleanMobile;
    FoodoraStorage.set("current_user", currentUser);

    // Update legacy profile
    const prof = FoodoraStorage.get("profile", {});
    prof.name = cleanName;
    prof.email = cleanEmail;
    prof.phone = cleanMobile.startsWith("0") ? "+94 " + cleanMobile.substring(1) : cleanMobile;
    FoodoraStorage.set("profile", prof);

    return { success: true, message: "Profile successfully updated!" };
  },

  // Change password
  changePassword(currentPassword, newPassword, confirmPassword) {
    const currentUser = this.getCurrentUser();
    if (!currentUser) return { success: false, message: "Not logged in" };

    if (!newPassword || newPassword.length < 6) {
      return { success: false, message: "New password must be at least 6 characters long." };
    }
    if (newPassword !== confirmPassword) {
      return { success: false, message: "New passwords do not match." };
    }

    const users = this.getUsers();
    const user = users.find(u => u.id === currentUser.id);
    if (!user) return { success: false, message: "User not found" };

    if (user.password !== currentPassword) {
      return { success: false, message: "Current password does not match." };
    }

    user.password = newPassword;
    this.saveUsers(users);

    return { success: true, message: "Password changed successfully!" };
  },

  // Saved Delivery Addresses Management
  getAddresses() {
    const defaultAddresses = [
      {
        id: "addr_1",
        label: "Home (Primary)",
        street: "18 Dalada Veediya",
        city: "Kandy",
        isDefault: true
      }
    ];
    const savedAddresses = FoodoraStorage.get("addresses", defaultAddresses);
    const addresses = savedAddresses.filter(address => address.id !== "addr_2");
    if (addresses.length !== savedAddresses.length) {
      FoodoraStorage.set("addresses", addresses);
    }
    return addresses;
  },

  saveAddress(addressObj) {
    const list = this.getAddresses();
    if (addressObj.isDefault) {
      list.forEach(a => a.isDefault = false);
    }
    if (addressObj.id) {
      const idx = list.findIndex(a => a.id === addressObj.id);
      if (idx > -1) list[idx] = addressObj;
      else list.push(addressObj);
    } else {
      addressObj.id = "addr_" + Date.now();
      list.push(addressObj);
    }
    FoodoraStorage.set("addresses", list);
    return list;
  },

  deleteAddress(id) {
    let list = this.getAddresses();
    list = list.filter(a => a.id !== id);
    FoodoraStorage.set("addresses", list);
    return list;
  }
};
