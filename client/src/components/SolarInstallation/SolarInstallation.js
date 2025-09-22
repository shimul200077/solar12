import React, { useState } from 'react'
import './SolarInstallation.css'

const SolarInstallation = () => {
    const [activeStep, setActiveStep] = useState(0)
    const [customerData, setCustomerData] = useState({
        name: '',
        email: '',
        phone: '',
        address: ''
    })
    
    const [systemData, setSystemData] = useState({
        capacity: '',
        panelType: '',
        inverterType: '',
        batteryCapacity: ''
    })
    
    const [dealerItems, setDealerItems] = useState([
        { item: 'Solar Panels', quantity: 1, unitCost: 15000, margin: 20 }
    ])
    
    const handleCustomerChange = (field, value) => {
        setCustomerData(prev => ({ ...prev, [field]: value }))
    }
    
    const handleSystemChange = (field, value) => {
        setSystemData(prev => ({ ...prev, [field]: value }))
    }
    
    const addDealerItem = () => {
        setDealerItems(prev => [...prev, { item: '', quantity: 1, unitCost: 0, margin: 20 }])
    }
    
    const updateDealerItem = (index, field, value) => {
        setDealerItems(prev => prev.map((item, i) => 
            i === index ? { ...item, [field]: value } : item
        ))
    }
    
    const removeDealerItem = (index) => {
        setDealerItems(prev => prev.filter((_, i) => i !== index))
    }
    
    const calculateTotal = () => {
        return dealerItems.reduce((total, item) => {
            const cost = item.quantity * item.unitCost
            const marginAmount = cost * (item.margin / 100)
            return total + cost + marginAmount
        }, 0)
    }
    
    const steps = ['Customer Info', 'System Design', 'Equipment & Pricing']
    
    return (
        <div className="solar-container">
            <div className="solar-header">
                <h1>Solar Installation Project</h1>
                <p>Create and manage solar installation projects</p>
            </div>
            
            <div className="stepper">
                {steps.map((step, index) => (
                    <div 
                        key={index} 
                        className={`step ${
                            index === activeStep ? 'active' : 
                            index < activeStep ? 'completed' : ''
                        }`}
                    >
                        {step}
                    </div>
                ))}
            </div>
            
            {activeStep === 0 && (
                <div className="solar-section">
                    <h2>Customer Information</h2>
                    <div className="form-grid">
                        <div className="form-group">
                            <label>Customer Name</label>
                            <input 
                                type="text" 
                                value={customerData.name}
                                onChange={(e) => handleCustomerChange('name', e.target.value)}
                                placeholder="Enter customer name"
                            />
                        </div>
                        <div className="form-group">
                            <label>Email</label>
                            <input 
                                type="email" 
                                value={customerData.email}
                                onChange={(e) => handleCustomerChange('email', e.target.value)}
                                placeholder="Enter email address"
                            />
                        </div>
                        <div className="form-group">
                            <label>Phone</label>
                            <input 
                                type="tel" 
                                value={customerData.phone}
                                onChange={(e) => handleCustomerChange('phone', e.target.value)}
                                placeholder="Enter phone number"
                            />
                        </div>
                        <div className="form-group">
                            <label>Address</label>
                            <textarea 
                                value={customerData.address}
                                onChange={(e) => handleCustomerChange('address', e.target.value)}
                                placeholder="Enter installation address"
                            />
                        </div>
                    </div>
                </div>
            )}
            
            {activeStep === 1 && (
                <div className="solar-section">
                    <h2>System Design</h2>
                    <div className="form-grid">
                        <div className="form-group">
                            <label>System Capacity (kW)</label>
                            <input 
                                type="number" 
                                value={systemData.capacity}
                                onChange={(e) => handleSystemChange('capacity', e.target.value)}
                                placeholder="Enter system capacity"
                            />
                        </div>
                        <div className="form-group">
                            <label>Panel Type</label>
                            <select 
                                value={systemData.panelType}
                                onChange={(e) => handleSystemChange('panelType', e.target.value)}
                            >
                                <option value="">Select panel type</option>
                                <option value="monocrystalline">Monocrystalline</option>
                                <option value="polycrystalline">Polycrystalline</option>
                                <option value="thin-film">Thin Film</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Inverter Type</label>
                            <select 
                                value={systemData.inverterType}
                                onChange={(e) => handleSystemChange('inverterType', e.target.value)}
                            >
                                <option value="">Select inverter type</option>
                                <option value="string">String Inverter</option>
                                <option value="power-optimizer">Power Optimizer</option>
                                <option value="microinverter">Microinverter</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Battery Capacity (kWh)</label>
                            <input 
                                type="number" 
                                value={systemData.batteryCapacity}
                                onChange={(e) => handleSystemChange('batteryCapacity', e.target.value)}
                                placeholder="Enter battery capacity (optional)"
                            />
                        </div>
                    </div>
                </div>
            )}
            
            {activeStep === 2 && (
                <div className="solar-section">
                    <h2>Equipment & Pricing</h2>
                    <button className="btn btn-primary" onClick={addDealerItem}>
                        Add Equipment
                    </button>
                    
                    <table className="equipment-table">
                        <thead>
                            <tr>
                                <th>Equipment</th>
                                <th>Quantity</th>
                                <th>Unit Cost (₹)</th>
                                <th>Margin (%)</th>
                                <th>Total (₹)</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {dealerItems.map((item, index) => {
                                const cost = item.quantity * item.unitCost
                                const marginAmount = cost * (item.margin / 100)
                                const total = cost + marginAmount
                                
                                return (
                                    <tr key={index}>
                                        <td>
                                            <input 
                                                type="text" 
                                                value={item.item}
                                                onChange={(e) => updateDealerItem(index, 'item', e.target.value)}
                                                placeholder="Equipment name"
                                            />
                                        </td>
                                        <td>
                                            <input 
                                                type="number" 
                                                value={item.quantity}
                                                onChange={(e) => updateDealerItem(index, 'quantity', parseInt(e.target.value) || 0)}
                                            />
                                        </td>
                                        <td>
                                            <input 
                                                type="number" 
                                                value={item.unitCost}
                                                onChange={(e) => updateDealerItem(index, 'unitCost', parseFloat(e.target.value) || 0)}
                                            />
                                        </td>
                                        <td>
                                            <input 
                                                type="number" 
                                                value={item.margin}
                                                onChange={(e) => updateDealerItem(index, 'margin', parseFloat(e.target.value) || 0)}
                                            />
                                        </td>
                                        <td>₹{total.toLocaleString()}</td>
                                        <td>
                                            <button 
                                                className="btn btn-danger" 
                                                onClick={() => removeDealerItem(index)}
                                            >
                                                Remove
                                            </button>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                    
                    <div className="cost-summary">
                        <div className="cost-row total">
                            <span>Total Project Cost:</span>
                            <span>₹{calculateTotal().toLocaleString()}</span>
                        </div>
                    </div>
                </div>
            )}
            
            <div className="solar-section">
                <button 
                    className="btn btn-primary" 
                    onClick={() => setActiveStep(Math.max(0, activeStep - 1))}
                    disabled={activeStep === 0}
                >
                    Previous
                </button>
                
                {activeStep < steps.length - 1 ? (
                    <button 
                        className="btn btn-primary" 
                        onClick={() => setActiveStep(Math.min(steps.length - 1, activeStep + 1))}
                    >
                        Next
                    </button>
                ) : (
                    <button className="btn btn-success">
                        Save Project
                    </button>
                )}
            </div>
        </div>
    )
}

export default SolarInstallation


