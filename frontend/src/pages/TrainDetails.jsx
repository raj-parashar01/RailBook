import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const TrainDetails = () => {
  const { trainNumber } = useParams();
  const navigate = useNavigate();

  // Dummy data (Baad mein Go backend API se fetch hoga)
  const trainData = {
    number: trainNumber || '12106',
    name: 'VIDARBHA EXPRESS',
    runsOn: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    source: { code: 'AMI', name: 'Amravati', time: '19:15' },
    destination: { code: 'CSMT', name: 'C Shivaji Maharaj T', time: '06:55' },
    duration: '11h 40m',
    distance: '672 km',
    classes: [
      { type: 'SL', name: 'Sleeper', fare: 385, status: 'AVAILABLE-0042', available: true },
      { type: '3A', name: 'AC 3 Tier', fare: 1035, status: 'AVAILABLE-0018', available: true },
      { type: '2A', name: 'AC 2 Tier', fare: 1480, status: 'RAC 12', available: true },
      { type: '1A', name: 'AC First Class', fare: 2490, status: 'WL 4', available: false },
    ],
    route: [
      { station: 'Amravati (AMI)', arrival: 'Source', departure: '19:15', halt: '-', distance: '0 km', day: 1 },
      { station: 'Badnera Jn (BD)', arrival: '19:37', departure: '19:40', halt: '3m', distance: '10 km', day: 1 },
      { station: 'Akola Jn (AK)', arrival: '20:42', departure: '20:45', halt: '3m', distance: '89 km', day: 1 },
      { station: 'Bhusaval Jn (BSL)', arrival: '22:50', departure: '22:55', halt: '5m', distance: '229 km', day: 1 },
      { station: 'Nashik Road (NK)', arrival: '02:27', departure: '02:30', halt: '3m', distance: '485 km', day: 2 },
      { station: 'Kalyan Jn (KYN)', arrival: '05:42', departure: '05:45', halt: '3m', distance: '619 km', day: 2 },
      { station: 'C Shivaji Maharaj T (CSMT)', arrival: '06:55', departure: 'Destination', halt: '-', distance: '672 km', day: 2 },
    ]
  };

  const [selectedClass, setSelectedClass] = useState(trainData.classes[0]);

  const handleBookNow = () => {
    if (!selectedClass.available) return;
    navigate('/book', { 
      state: { 
        train: trainData, 
        selectedClass 
      } 
    });
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
      
      {/* 1. Train Header Card */}
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between border-b pb-4 gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="bg-blue-900 text-white text-sm font-bold px-3 py-1 rounded">
                {trainData.number}
              </span>
              <h1 className="text-2xl font-bold text-gray-800">{trainData.name}</h1>
            </div>
            <p className="text-sm text-gray-500 mt-1">Superfast Express • Pantry Available</p>
          </div>

          {/* Running Days */}
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <span className="text-gray-500 mr-1">Runs on:</span>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, idx) => (
              <span 
                key={idx} 
                className="w-6 h-6 flex items-center justify-center rounded bg-green-100 text-green-700"
              >
                {day}
              </span>
            ))}
          </div>
        </div>

        {/* Route & Timing Summary */}
        <div className="grid grid-cols-3 items-center pt-5 text-center md:text-left">
          <div>
            <p className="text-2xl font-bold text-gray-900">{trainData.source.time}</p>
            <p className="font-semibold text-gray-700">{trainData.source.name} ({trainData.source.code})</p>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-xs font-medium text-gray-500">{trainData.duration}</span>
            <div className="w-full max-w-40 h-0.5 bg-gray-300 my-2 relative">
              <div className="w-2 h-2 rounded-full bg-blue-600 absolute -top-0.75 left-0"></div>
              <div className="w-2 h-2 rounded-full bg-blue-600 absolute -top-0.75 right-0"></div>
            </div>
            <span className="text-xs text-blue-600 font-medium">{trainData.distance}</span>
          </div>

          <div className="text-center md:text-right">
            <p className="text-2xl font-bold text-gray-900">{trainData.destination.time}</p>
            <p className="font-semibold text-gray-700">{trainData.destination.name} ({trainData.destination.code})</p>
          </div>
        </div>
      </div>

      {/* 2. Class Selection & Fare Cards */}
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4">Select Class & Check Availability</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {trainData.classes.map((cls) => {
            const isSelected = selectedClass.type === cls.type;
            return (
              <div
                key={cls.type}
                onClick={() => setSelectedClass(cls)}
                className={`cursor-pointer rounded-lg p-4 border-2 transition-all ${
                  isSelected 
                    ? 'border-blue-600 bg-blue-50/50' 
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-gray-800">{cls.name} ({cls.type})</span>
                  <span className="font-bold text-lg text-gray-900">₹{cls.fare}</span>
                </div>
                <p className={`text-sm font-semibold ${
                  cls.status.includes('AVAILABLE') 
                    ? 'text-green-600' 
                    : cls.status.includes('RAC') 
                      ? 'text-amber-600' 
                      : 'text-red-600'
                }`}>
                  {cls.status}
                </p>
              </div>
            );
          })}
        </div>

        {/* Action Bar */}
        <div className="mt-6 pt-4 border-t flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-sm text-gray-600">
              Selected: <span className="font-bold text-gray-900">{selectedClass.name} ({selectedClass.type})</span>
            </p>
            <p className="text-xl font-bold text-blue-900">Total Fare: ₹{selectedClass.fare}</p>
          </div>

          <button
            onClick={handleBookNow}
            disabled={!selectedClass.available}
            className={`w-full sm:w-auto font-bold py-3 px-8 rounded-lg shadow transition ${
              selectedClass.available
                ? 'bg-orange-600 hover:bg-orange-700 text-white cursor-pointer'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {selectedClass.available ? 'Book Now' : 'Not Available'}
          </button>
        </div>
      </div>

      {/* 3. Train Route / Schedule Table */}
      <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
        <div className="p-6 border-b">
          <h2 className="text-lg font-bold text-gray-800">Train Route & Schedule</h2>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-100 text-gray-600 text-sm uppercase">
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Station Name (Code)</th>
                <th className="py-3 px-4">Arrival</th>
                <th className="py-3 px-4">Departure</th>
                <th className="py-3 px-4">Halt</th>
                <th className="py-3 px-4">Distance</th>
                <th className="py-3 px-4">Day</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-sm">
              {trainData.route.map((stop, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="py-3 px-4 font-medium text-gray-500">{index + 1}</td>
                  <td className="py-3 px-4 font-semibold text-gray-800">{stop.station}</td>
                  <td className="py-3 px-4 text-gray-600">{stop.arrival}</td>
                  <td className="py-3 px-4 text-gray-600">{stop.departure}</td>
                  <td className="py-3 px-4 text-gray-500">{stop.halt}</td>
                  <td className="py-3 px-4 text-gray-600">{stop.distance}</td>
                  <td className="py-3 px-4 text-gray-600">Day {stop.day}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default TrainDetails;