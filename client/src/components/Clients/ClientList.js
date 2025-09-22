 /* eslint-disable */
import React, { useState, useEffect} from 'react'
import Clients from './Clients'
import AddClient from './AddClient'
import { getClientsByUser, deleteClient } from '../../actions/clientActions'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, useHistory } from 'react-router-dom'
import NoData from '../svgIcons/NoData'
import Spinner from '../Spinner/Spinner'


const ClientList = () => {

    const history = useHistory()
    const location = useLocation()
    const [open, setOpen] = useState(false)
    const [currentId, setCurrentId] = useState(null)
    const [search, setSearch] = useState('')
    const dispatch = useDispatch()
    const user = JSON.parse(localStorage.getItem('profile'))
    const {clients = []} = useSelector((state) => state.clients)
    const isLoading = useSelector(state => state.clients.isLoading)
    
    // Filter clients based on search
    const filteredClients = clients.filter(client => 
        client.name?.toLowerCase().includes(search.toLowerCase()) ||
        client.phone?.includes(search) ||
        client.email?.toLowerCase().includes(search.toLowerCase()) ||
        client.companyName?.toLowerCase().includes(search.toLowerCase())
    )
    // const clients = []

    
    // useEffect(() => {
    // }, [currentId, dispatch]);
    
//     useEffect(() => {
//         dispatch(getClients(1));
//         // dispatch(getClientsByUser({userId : user?.result?._id}));
//         // dispatch(getClientsByUser({ search :user?.result?._id, tags: tags.join(',') }));
//     },[location]
// )

useEffect(() => {
    dispatch(getClientsByUser({ search: user?.result?._id || user.result.googleId }));
  },[location, dispatch])

  const refreshCustomerList = () => {
    dispatch(getClientsByUser({ search: user?.result?._id || user.result.googleId }));
  }

  if(!user) {
    history.push('/login')
  }

  
  if(isLoading) {
    return  <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', paddingTop: '20px'}}>
        <Spinner />
    </div>
  }

    return (
        <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
            <AddClient 
                open={open} 
                setOpen={setOpen}
                currentId={currentId}
                setCurrentId={setCurrentId}
            />
            
            {/* Search and Action Bar */}
            <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                marginBottom: '20px', 
                flexWrap: 'wrap',
                gap: '15px'
            }}>
                <div style={{ minWidth: '250px' }}>
                    <label style={{ 
                        display: 'block', 
                        fontSize: '15px', 
                        fontWeight: 'bold', 
                        marginBottom: '5px' 
                    }}>
                        SEARCH
                    </label>
                    <input
                        type="text"
                        placeholder="Type here..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '10px',
                            border: '1px solid #ddd',
                            borderRadius: '4px',
                            backgroundColor: '#21252908',
                            fontSize: '14px'
                        }}
                    />
                </div>
                <div style={{ 
                    display: 'flex', 
                    gap: '10px', 
                    alignItems: 'flex-end' 
                }}>
                    <button
                        onClick={() => setOpen(true)}
                        style={{
                            padding: '10px 20px',
                            backgroundColor: '#1976D2',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '14px',
                            fontWeight: '500'
                        }}
                    >
                        Add Customer
                    </button>
                    <button
                        onClick={refreshCustomerList}
                        style={{
                            padding: '10px 20px',
                            backgroundColor: '#28a745',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '14px',
                            fontWeight: '500'
                        }}
                    >
                        Refresh
                    </button>
                </div>
            </div>

            {/* Customer Table */}
            <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                {!isLoading && filteredClients.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '60px 0' }}>
                        <NoData />
                        <h4 style={{ color: '#666', marginTop: '20px' }}>
                            {search ? 'No customers found matching your search!' : 'No customers yet!'}
                        </h4>
                    </div>
                )}
                
                {!isLoading && filteredClients.length > 0 && (
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                            <tr>
                                <th style={{ 
                                    padding: '15px 10px', 
                                    textAlign: 'center', 
                                    fontWeight: 'bold',
                                    width: '60px'
                                }}>
                                    S. No.
                                </th>
                                <th style={{ 
                                    padding: '15px 10px', 
                                    textAlign: 'left', 
                                    fontWeight: 'bold',
                                    minWidth: '120px'
                                }}>
                                    NAME
                                </th>
                                <th style={{ 
                                    padding: '15px 10px', 
                                    textAlign: 'left', 
                                    fontWeight: 'bold',
                                    minWidth: '120px'
                                }}>
                                    PHONE
                                </th>
                                <th style={{ 
                                    padding: '15px 10px', 
                                    textAlign: 'left', 
                                    fontWeight: 'bold',
                                    minWidth: '150px'
                                }}>
                                    EMAIL
                                </th>
                                <th style={{ 
                                    padding: '15px 10px', 
                                    textAlign: 'left', 
                                    fontWeight: 'bold',
                                    minWidth: '120px'
                                }}>
                                    COMPANY
                                </th>
                                <th style={{ 
                                    padding: '15px 10px', 
                                    textAlign: 'center', 
                                    fontWeight: 'bold',
                                    width: '100px'
                                }}>
                                    ACTIONS
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredClients.map((client, index) => (
                                <tr key={client._id} style={{ 
                                    borderBottom: '1px solid #dee2e6',
                                    '&:hover': { backgroundColor: '#f8f9fa' }
                                }}>
                                    <td style={{ 
                                        padding: '12px 10px', 
                                        textAlign: 'center',
                                        fontSize: '14px'
                                    }}>
                                        {index + 1}.
                                    </td>
                                    <td style={{ 
                                        padding: '12px 10px',
                                        fontSize: '14px'
                                    }}>
                                        {client.name || client.firstName || 'N/A'}
                                    </td>
                                    <td style={{ 
                                        padding: '12px 10px',
                                        fontSize: '14px'
                                    }}>
                                        {client.phone || 'N/A'}
                                    </td>
                                    <td style={{ 
                                        padding: '12px 10px',
                                        fontSize: '14px'
                                    }}>
                                        {client.email || 'N/A'}
                                    </td>
                                    <td style={{ 
                                        padding: '12px 10px',
                                        fontSize: '14px'
                                    }}>
                                        {client.companyName || 'N/A'}
                                    </td>
                                    <td style={{ 
                                        padding: '12px 10px', 
                                        textAlign: 'center'
                                    }}>
                                        <div style={{ display: 'flex', gap: '5px', justifyContent: 'center' }}>
                                            <button
                                                onClick={() => {
                                                    setCurrentId(client._id)
                                                    setOpen(true)
                                                }}
                                                style={{
                                                    padding: '5px 10px',
                                                    backgroundColor: '#ffc107',
                                                    color: 'white',
                                                    border: 'none',
                                                    borderRadius: '3px',
                                                    cursor: 'pointer',
                                                    fontSize: '12px'
                                                }}
                                                title="Edit"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => {
                                                    if(window.confirm('Are you sure you want to delete this customer?')) {
                                                        dispatch(deleteClient(client._id, () => {}))
                                                    }
                                                }}
                                                style={{
                                                    padding: '5px 10px',
                                                    backgroundColor: '#dc3545',
                                                    color: 'white',
                                                    border: 'none',
                                                    borderRadius: '3px',
                                                    cursor: 'pointer',
                                                    fontSize: '12px'
                                                }}
                                                title="Delete"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    )
}

export default ClientList

